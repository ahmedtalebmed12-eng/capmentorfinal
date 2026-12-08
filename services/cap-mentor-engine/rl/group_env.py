import random
import gymnasium as gym
import numpy as np
from .group_core import ACTIONS,FEATURES,FEATURES_V2,GOALS,MAX_TURNS,STUDENTS,bounded,initial_state,observation,observation_v2,action_mask,apply_teacher,decide

ADDRESSES=['all']+[s['id'] for s in STUDENTS]


class GroupEnvironment(gym.Env):
    """Classe fictive. Par défaut (randomized=False) : environnement v1 inchangé, utilisé pour la comparaison.

    randomized=True : profils d'élèves, style et ciblage du professeur tirés au hasard, style pouvant
    changer en cours de séance. difficulty (0..1) élargit ces tirages : c'est le levier du curriculum.
    """
    metadata={'render_modes':[]}

    def __init__(self,observation_version='v1',randomized=False,difficulty=1.):
        super().__init__();self.version=observation_version;self.randomized=randomized;self.difficulty=float(difficulty)
        size=len(FEATURES_V2 if observation_version=='v2' else FEATURES)
        self.observation_space=gym.spaces.Box(0.,1.,shape=(size,),dtype=np.float32);self.action_space=gym.spaces.Discrete(len(ACTIONS));self.state=None

    def set_difficulty(self,value):self.difficulty=max(0.,min(1.,float(value)))

    def _observe(self):return np.array((observation_v2 if self.version=='v2' else observation)(self.state),dtype=np.float32)

    def reset(self,*,seed=None,options=None):
        super().reset(seed=seed);self.rng=random.Random(int(self.np_random.integers(0,2**31)))
        if not self.randomized:
            self.style=self.rng.choice(['attentive','hurried','mixed']);self.state=initial_state(self.rng.choice(GOALS),self.rng)
        else:
            d=self.difficulty;spread=.4+.6*d
            # Probabilité de bonnes pratiques : centrée sur 0,5, d'autant plus extrême que d est grand.
            self.chance=bounded(.5+self.rng.uniform(-.35,.35)*spread)
            self.dismiss=self.rng.uniform(0,.05+.25*d)
            weights=[self.rng.random()**(1+2*d) for _ in ADDRESSES];self.address_weights=[w/sum(weights) for w in weights]
            self.switch=self.rng.random()<.35*d
            state=initial_state(self.rng.choice(GOALS))
            for s in state['students']:
                for key in ['understanding','engagement','confidence','frustration']:s[key]=bounded(s[key]+self.rng.uniform(-.35,.35)*spread)
            self.state=state
        self._teacher();return self._observe(),{}

    def _teacher(self):
        if not self.randomized:
            chance={'attentive':.8,'mixed':.5,'hurried':.2}[self.style]
            signals=[float(self.rng.random()<chance) for _ in range(3)]+[float(self.rng.random()<(1-chance)*.15)]
            self.state=apply_teacher(self.state,address=self.rng.choice(['all','sami','yassine','ines']),signals=signals);return
        if self.switch and self.state['turn']==MAX_TURNS//2:self.chance=1-self.chance
        signals=[float(self.rng.random()<self.chance) for _ in range(3)]+[float(self.rng.random()<(1-self.chance)*self.dismiss*2)]
        address=self.rng.choices(ADDRESSES,weights=self.address_weights)[0]
        self.state=apply_teacher(self.state,address=address,signals=signals)

    def action_masks(self):return np.array(action_mask(self.state),dtype=bool)

    def step(self,action):
        self.state,reward,event=decide(self.state,int(action));done=self.state['turn']>=MAX_TURNS
        if not done:self._teacher()
        return self._observe(),reward,False,done,{'event':event,'coverage':sum(s['interventions']>0 for s in self.state['students'])/3}
