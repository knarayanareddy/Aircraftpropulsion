#!/usr/bin/env python3
"""Numerical regression checks for the browser-based 2-D Euler ramp solver."""
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
script = r'''
global.window = global;
require('./tools/ramp2d.js');
const flat = new PropRamp2D(32, {M: 2, theta1: 0, theta2: 0, x0: .45, x1: 1.5});
for (let i = 0; i < 20; i++) flat.step();
const ff = flat.fields();
const maxFlatP = Math.max(...ff.pr), minFlatP = Math.min(...ff.pr);
const ramp = new PropRamp2D(64, {M: 2, theta1: 10*Math.PI/180, theta2: 0, x0: .45, x1: 1.5});
for (let i = 0; i < 240; i++) ramp.step();
console.log(JSON.stringify({ maxFlatP, minFlatP, steps: ramp.steps, t: ramp.t,
  angle: ramp.measureShockAngle(.9, 1.706578), solid: ramp.fields().solid.reduce((a,b)=>a+b,0) }));
'''
# Load the exact weak-shock reference independently, then execute the numerical solver.
script = script.replace("require('./tools/ramp2d.js');", "require('./tools/ramp2d.js'); require('./tools/shocks.js');")
data = json.loads(subprocess.check_output(['node', '-e', script], cwd=ROOT, text=True))
assert data['steps'] == 240 and data['t'] > 0, data
assert abs(data['maxFlatP'] - 1) < 1e-6 and abs(data['minFlatP'] - 1) < 1e-6, data
assert data['solid'] > 0, data
# Independent weak-branch reference angle for M=2, theta=10 degrees is 39.31393°.
assert data['angle'] is not None and abs(data['angle'] - 39.3139318448) < 2.0, data
print('PASS  2-D Euler: uniform zero-turn preservation, finite ramp geometry, and shock angle within 2° of weak-shock theory')
