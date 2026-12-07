#!/usr/bin/env python3
"""Independent reference checks for tools/shocks.js normal/oblique shock solver."""
import json, math, subprocess
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
script = r'''
global.window = global;
require('./tools/shocks.js');
const result = {
  normal: PropShocks.normalShock(2),
  normal25: PropShocks.normalShock(2.5),
  oblique: PropShocks.obliqueShock(2, 10),
  max: PropShocks.maxDeflection(2),
  detached: PropShocks.obliqueShock(2, 23.1),
  zero: PropShocks.obliqueShock(2, 0)
};
console.log(JSON.stringify(result));
'''
out = subprocess.check_output(['node', '-e', script], cwd=ROOT, text=True)
data = json.loads(out)
def close(actual, expected, tol=1e-8):
    return abs(actual - expected) <= tol
# Independent normal-shock checks for M1=2, gamma=1.4.
n = data['normal']
expected_normal = {'M2': 1 / math.sqrt(3), 'p2p1': 4.5, 'rho2rho1': 8 / 3, 'T2T1': 27 / 16, 'pt2pt1': 0.7208738614847455}
for key, value in expected_normal.items():
    assert close(n[key], value), (key, n[key], value)
# Independent normal-shock inlet benchmark used in Lesson 09 at M1=2.5.
assert close(data['normal25']['pt2pt1'], 0.4990148120291512, 1e-10)
# Independently check the theta-beta-M relation and perfect-gas jump relations.
o = data['oblique']; g = 1.4; M1 = 2.0
beta = math.radians(o['betaDeg']); theta = math.radians(10)
rhs = math.tan(theta)
lhs = 2 / math.tan(beta) * (M1 * M1 * math.sin(beta) ** 2 - 1) / (M1 * M1 * (g + math.cos(2 * beta)) + 2)
assert abs(lhs - rhs) < 1e-10, (lhs, rhs)
Mn1 = M1 * math.sin(beta)
expected_p = 1 + 2 * g / (g + 1) * (Mn1 ** 2 - 1)
assert close(o['p2p1'], expected_p)
assert close(o['M2'], 1.640522229001082, 1e-9)
assert close(o['pt2pt1'], 0.9846440225034329, 1e-9)
assert o['pt2pt1'] < 1 and o['pt2pt1'] > n['pt2pt1']
assert data['max']['thetaDeg'] > 22.9 and data['max']['thetaDeg'] < 23.1
assert not data['detached']['valid'] and 'No attached' in data['detached']['warning']
assert data['zero']['valid'] and data['zero']['noShock'] and data['zero']['pt2pt1'] == 1
print('PASS  normal shocks (M=2, 2.5), theta-beta-M relation, weak-shock recovery, detachment guard, zero-turn limit')
