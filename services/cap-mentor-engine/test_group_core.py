import copy
import math
import random
import tempfile
import unittest
from pathlib import Path
from rl.group_core import *

class GroupCoreTest(unittest.TestCase):
    def test_states_are_separate_and_observations_bounded(self):
        original=initial_state();state=apply_teacher(original,'Merci, Sami, essayons un exemple ensemble.','sami')
        self.assertEqual(original['students'][0]['understanding'],.3)
        self.assertGreater(state['students'][0]['understanding'],original['students'][0]['understanding'])
        self.assertEqual(state['students'][1]['understanding'],original['students'][1]['understanding'])
        self.assertEqual(len(observation(state)),len(FEATURES));self.assertTrue(all(0<=x<=1 for x in observation(state)))
    def test_v2_observation_adds_memory_and_keeps_v1_contract(self):
        self.assertNotEqual(CONTRACT,CONTRACT_V2);self.assertEqual(FEATURES_V2[:len(FEATURES)],FEATURES)
        state=apply_teacher(initial_state('clarte'),'Merci, un exemple ?','all');self.assertEqual(len(observation_v2(state)),len(FEATURES_V2))
        state,_,_=decide(state,reference_action(state));state=apply_teacher(state,'Tais-toi.','all')
        values=observation_v2(state);self.assertTrue(all(0<=x<=1 for x in values))
        self.assertEqual(values[:len(FEATURES)],observation(state))
        speaker=state['events'][-1]['speaker'];self.assertEqual(values[FEATURES_V2.index('memory1.speaker.'+speaker)],1.)
        self.assertGreater(state['teacher_avg'][3],0);self.assertLess(state['teacher_avg'][3],1)
    def test_v2_policy_is_dispatched_by_contract(self):
        width=len(FEATURES_V2);layers=[{'weights':[[0.]*width for _ in ACTIONS],'bias':[0.]*len(ACTIONS),'activation':'linear'}]
        with tempfile.TemporaryDirectory() as folder:
            path=Path(folder)/'policy.json';state=apply_teacher(initial_state(),'Comment ?','all')
            path.write_text(json.dumps({'version':'v2-test','contract':CONTRACT_V2,'evaluation_passed':True,'layers':layers}))
            self.assertEqual(policy_action(state,path)[1]['kind'],'ppo')
            path.write_text(json.dumps({'version':'v2-test','contract':CONTRACT,'evaluation_passed':True,'layers':layers}))
            self.assertEqual(policy_action(state,path)[1]['kind'],'reference')
    def test_varied_environment_keeps_default_v1_episodes_identical(self):
        from rl.group_env import GroupEnvironment
        a=GroupEnvironment();b=GroupEnvironment('v2');oa,_=a.reset(seed=7);ob,_=b.reset(seed=7)
        self.assertEqual(list(oa),list(ob[:len(FEATURES)]))
        hard=GroupEnvironment('v2',randomized=True,difficulty=1.);obs,_=hard.reset(seed=7);self.assertEqual(len(obs),len(FEATURES_V2))
        hard.set_difficulty(5);self.assertEqual(hard.difficulty,1.)
    def test_masks_bound_disruption_and_invalid_choices(self):
        state=initial_state('participation');self.assertFalse(any(action_mask(state)[i] for i,name in enumerate(ACTIONS) if name.endswith(':distract')))
        next_state,reward,event=decide(state,10000);self.assertTrue(event['invalid']);self.assertLess(reward,0);self.assertEqual(next_state['turn'],1)
        for _ in range(MAX_TURNS):
            state=apply_teacher(state,'Un exemple ensemble ?');state,_,event=decide(state,reference_action(state))
            self.assertFalse(event['invalid']);self.assertLessEqual(state['distractions'],2)
    def test_fallback_and_export_contract(self):
        state=apply_teacher(initial_state(),'Pourquoi ?')
        self.assertEqual(policy_action(state,'/missing-policy.json')[0],reference_action(state))
        with tempfile.TemporaryDirectory() as folder:
            path=Path(folder)/'policy.json';path.write_text('{"evaluation_passed":true,"contract":"other"}')
            self.assertEqual(policy_action(state,path)[1]['kind'],'reference')
    def test_rewards_do_not_fabricate_understanding(self):
        state=apply_teacher(initial_state(),'Comment ?');before=[s['understanding'] for s in state['students']]
        updated,_,event=decide(state,reference_action(state))
        self.assertEqual(before,[s['understanding'] for s in updated['students']]);self.assertEqual(len(updated['events']),1)

if __name__=='__main__':unittest.main()
