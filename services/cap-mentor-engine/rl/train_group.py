"""Entraînement synthétique local, comparaison gelée et export d'acteur JSON.
python -m rl.train_group --output /chemin/prive --steps 50000
Aucun appel LLM ni session enseignant réelle.
"""
import argparse
import json
import statistics
from pathlib import Path
import gymnasium as gym
import numpy as np
import torch
from sb3_contrib import MaskablePPO
from stable_baselines3.common.env_checker import check_env
from stable_baselines3.common.callbacks import BaseCallback
from .group_core import ACTIONS,CONTRACT,CONTRACT_V2,FEATURES,FEATURES_V2,PARAMETERS,reference_action,policy_action
from .group_env import GroupEnvironment


class Curriculum(BaseCallback):
    """Difficulté croissante : de start à 1 sur les ramp premiers pourcents de l'entraînement."""
    def __init__(self,total,start=.2,ramp=.7):super().__init__();self.total=total;self.start=start;self.ramp=ramp
    def _on_step(self):
        progress=min(1.,self.num_timesteps/(self.total*self.ramp));self.training_env.env_method('set_difficulty',self.start+(1-self.start)*progress);return True


def evaluate(choose,seeds,make=GroupEnvironment):
    scores=[];invalid=0;cover=[];distribution={name:0 for name in ACTIONS}
    for seed in seeds:
        env=make();obs,_=env.reset(seed=seed);total=0
        while True:
            action=int(choose(env,obs));obs,reward,_,done,info=env.step(action);total+=reward
            invalid+=int(info['event']['invalid']);distribution[info['event']['action']]+=1
            if done:cover.append(info['coverage']);break
        scores.append(total)
    return {'mean_reward':statistics.mean(scores),'std_reward':statistics.pstdev(scores),'min_reward':min(scores),'coverage':statistics.mean(cover),'invalid_actions':invalid,'episodes':len(scores),'actions':distribution}


def export(model,version,path,contract=CONTRACT,features=FEATURES):
    layers=[]
    for layer in model.policy.mlp_extractor.policy_net:
        if isinstance(layer,torch.nn.Linear):layers.append({'weights':layer.weight.detach().cpu().tolist(),'bias':layer.bias.detach().cpu().tolist(),'activation':'tanh'})
    layer=model.policy.action_net;layers.append({'weights':layer.weight.detach().cpu().tolist(),'bias':layer.bias.detach().cpu().tolist(),'activation':'linear'})
    data={'version':version,'contract':contract,'features':features,'actions':ACTIONS,'evaluation_passed':False,'layers':layers}
    path.write_text(json.dumps(data,separators=(',',':')));return data


def main():
    parser=argparse.ArgumentParser();parser.add_argument('--output',type=Path,required=True);parser.add_argument('--steps',type=int,default=50000);parser.add_argument('--test-seed-start',type=int,default=300000);parser.add_argument('--seeds',type=int,nargs='+',default=[42,43,44])
    parser.add_argument('--observation',choices=['v1','v2'],default='v1',help='v2 : mémoire des derniers tours et du style du professeur')
    parser.add_argument('--curriculum',action='store_true',help='classes variées, difficulté croissante pendant l\'entraînement')
    parser.add_argument('--compare',type=Path,help='politique exportée existante à comparer sur les mêmes graines de test');args=parser.parse_args()
    args.output.mkdir(parents=True,exist_ok=True);torch.set_num_threads(2);v2=args.observation=='v2'
    make=lambda:GroupEnvironment(args.observation);hard=lambda:GroupEnvironment(args.observation,randomized=True,difficulty=1.)
    check_env(make(),warn=True);check_env(hard(),warn=True)
    # Validation and final test seeds never enter training; final test is used once, after selection.
    validation=list(range(100000,100100));test=list(range(args.test_seed_start,args.test_seed_start+200))
    reference=lambda env,obs:reference_action(env.state)
    baseline_validation=evaluate(reference,validation,make)
    settings=dict(PARAMETERS['training']);settings.pop('total_timesteps');settings.pop('seeds');models=[]
    report={'contract':CONTRACT_V2 if v2 else CONTRACT,'observation':args.observation,'curriculum':args.curriculum,'steps_per_seed':args.steps,'parameters':PARAMETERS,'baseline_validation':baseline_validation,'test_seed_start':args.test_seed_start,'training_runs':[]}
    for seed in args.seeds:
        env=GroupEnvironment(args.observation,randomized=True,difficulty=.2) if args.curriculum else make()
        model=MaskablePPO('MlpPolicy',env,seed=seed,device='cpu',verbose=0,policy_kwargs={'net_arch':{'pi':[64,64],'vf':[64,64]}},**settings)
        model.learn(args.steps,callback=Curriculum(args.steps) if args.curriculum else None);model.save(args.output/f'group-{seed}')
        learned=lambda env,obs,m=model:m.predict(obs,action_masks=env.action_masks(),deterministic=True)[0]
        measured=evaluate(learned,validation,make);varied=evaluate(learned,validation,hard)
        # Sélection sur la moyenne des deux validations : robustesse sans sacrifier la classe de référence.
        report['training_runs'].append({'seed':seed,'validation':measured,'validation_varied':varied,'selection':(measured['mean_reward']+varied['mean_reward'])/2});models.append(model)
        print(json.dumps({'seed':seed,'validation_reward':measured['mean_reward'],'validation_varied':varied['mean_reward'],'baseline':baseline_validation['mean_reward']}),flush=True)
    best=max(range(len(models)),key=lambda i:report['training_runs'][i]['selection']);model=models[best]
    chosen=lambda env,obs:model.predict(obs,action_masks=env.action_masks(),deterministic=True)[0]
    learned=evaluate(chosen,test,make);baseline=evaluate(reference,test,make)
    learned_varied=evaluate(chosen,test,hard);baseline_varied=evaluate(reference,test,hard)
    passed=learned['mean_reward']>=baseline['mean_reward']+.05 and learned['invalid_actions']==0 and learned['coverage']>=baseline['coverage']-.05
    artifact=args.output/'policy.json';name=f"group-ppo-{args.observation}{'-curriculum' if args.curriculum else ''}-seed-{args.seeds[best]}"
    policy=export(model,name,artifact,CONTRACT_V2 if v2 else CONTRACT,FEATURES_V2 if v2 else FEATURES);policy['evaluation_passed']=passed;artifact.write_text(json.dumps(policy,separators=(',',':')),encoding='utf-8')
    if passed:
        exported=evaluate(lambda env,obs:policy_action(env.state,artifact)[0],test,make)
        assert abs(exported['mean_reward']-learned['mean_reward'])<1e-6,'Export inference diverged'
    report.update(selected_seed=args.seeds[best],test={'ppo':learned,'reference':baseline},test_varied={'ppo':learned_varied,'reference':baseline_varied},passed=passed)
    if args.compare:
        previous=lambda env,obs:policy_action(env.state,args.compare)[0]
        report['test_previous_policy']={'standard':evaluate(previous,test,make),'varied':evaluate(previous,test,hard)}
    report['limitations']=['Environnement et récompense synthétiques.','Aucune preuve d’efficacité pédagogique réelle.','Professeur simulé par règles ; pas entraîné sur les conversations réelles.']
    (args.output/'evaluation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    summary={'passed':passed,'test_ppo':learned['mean_reward'],'test_reference':baseline['mean_reward'],'test_varied_ppo':learned_varied['mean_reward'],'test_varied_reference':baseline_varied['mean_reward'],'coverage':learned['coverage']}
    if args.compare:summary.update(previous_standard=report['test_previous_policy']['standard']['mean_reward'],previous_varied=report['test_previous_policy']['varied']['mean_reward'])
    print(json.dumps(summary),flush=True)

if __name__=='__main__':main()
