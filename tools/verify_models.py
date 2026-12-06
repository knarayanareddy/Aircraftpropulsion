#!/usr/bin/env python3
"""
verify_models.py - independent re-implementation check of every numeric model in the course.

The Python below is written from the equations printed in the lessons (not copied from the JS) and
compared with the *shipped* JavaScript (tools/turbojet.js, tools/ramjet.js, tools/turbofan.js,
tools/turboprop.js, tools/cycle.js and the solvers in app/lab.html), executed by tools/dump_models.mjs. It also re-derives the headline numbers
quoted in lesson prose. Tolerance: relative 1e-6 (models) / displayed rounding (prose).
"""
import json, math, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
raw = subprocess.run(["node", str(ROOT / "tools/dump_models.mjs")], capture_output=True, text=True, cwd=ROOT)
if raw.returncode: sys.exit("dump_models.mjs failed:\n" + raw.stderr)
D = json.loads(raw.stdout)
fails, n = [], 0
def chk(name, got, exp, tol=1e-6):
    global n; n += 1
    if got is None or exp is None:
        if got is not exp and not (got is None and exp is None): fails.append(f"{name}: got {got}, expected {exp}")
        return
    if abs(got - exp) > tol * max(1, abs(exp)): fails.append(f"{name}: got {got!r}, expected {exp!r}")

# ---------------- turbojet (Lesson 05 equations) ----------------
def turbojet(PRc, T04, m):
    g, cp, R, T02, p02, ec, et, en, eb, sb, LHV = 1.4, 1004, 287, 288.15, 101325, .86, .90, .95, .99, .95, 43e6
    k = (g - 1) / g
    T03 = T02 * (1 + (PRc**k - 1) / ec); p04 = p02 * PRc * sb
    den = eb * LHV - cp * T04
    if T04 <= T03 or den <= 0: return None
    f = cp * (T04 - T03) / den
    T05 = T04 - (T03 - T02) / (1 + f); T05s = T04 - (T04 - T05) / et
    p05 = p04 * (T05s / T04)**(1 / k)
    if p05 <= p02: return None
    T8s = T05 * (p02 / p05)**k; V8 = math.sqrt(2 * en * cp * (T05 - T8s))
    return dict(T03=T03, f=f, T05=T05, p05=p05, V8=V8, specificThrust=(1 + f) * V8, thrust=m * (1 + f) * V8)
for c in D["turbojet"]:
    e = turbojet(c["in"]["PRc"], c["in"]["T04"], c["in"]["mAir"]); o = c["out"]; tag = f"turbojet {c['in']}"
    if e is None: chk(tag + " valid", 1 if o["valid"] else 0, 0)
    else:
        chk(tag + " valid", 1 if o["valid"] else 0, 1)
        for key in e: chk(f"{tag} {key}", o.get(key), e[key])
# ---------------- ramjet (Lesson 09 equations) ----------------
def ramjet(M, sd, Tt3):
    g, R, cp, T0, p0, Q, eb, sb = 1.4, 287, 1005, 220, 26500, 43e6, .99, .95
    tau = 1 + .2 * M * M; Tt2 = T0 * tau; pt0 = p0 * tau**3.5; pt3 = sb * sd * pt0
    V0 = M * math.sqrt(g * R * T0)
    den = eb * Q - cp * Tt3
    if Tt3 <= Tt2 or den <= 0 or pt3 <= p0: return dict(V0=V0, F=None)
    T4 = Tt3 * (p0 / pt3)**(.4 / 1.4); V4 = math.sqrt(2 * cp * (Tt3 - T4)); f = cp * (Tt3 - Tt2) / den
    return dict(V0=V0, F=(1 + f) * V4 - V0, f=f, V4=V4)
for c in D["ramjet"]:
    i, o = c["in"], c["out"]; e = ramjet(i["mach"], i["recovery"], i["Tt3"]); tag = f"ramjet {i}"
    chk(tag + " V0", o["V0"], e["V0"])
    chk(tag + " F", o["specificThrust"], e["F"])
# ---------------- Brayton (Lesson 04 / lab 4 / cycle.js) ----------------
def bray(PR, T3, ec, et, T1=288, cp=1005):
    x = PR**(.4 / 1.4); T2 = T1 + T1 * (x - 1) / ec; T4 = T3 - et * (T3 - T3 / x)
    wc, wt, q = cp * (T2 - T1), cp * (T3 - T4), cp * (T3 - T2)
    return dict(T2=T2, T4=T4, wc=wc, wt=wt, wnet=wt - wc, q=q, eta=(wt - wc) / q if q > 0 else None)
for c in D["lab"]["brayton"]:
    a = c["in"]; e = bray(*a); o = c["out"]
    for key in ("T2", "T4", "wc", "wt", "wnet", "q"): chk(f"lab.brayton {a} {key}", o[key], e[key])
    chk(f"lab.brayton {a} eta", o["eta"], e["eta"])
for c in D["cycle"]:
    a = c["in"]; e = bray(a["PR"], a["T3"], a["ec"], a["et"]); o = c["out"]
    chk(f"cycle.js {a} T2", o["T"][1], e["T2"]); chk(f"cycle.js {a} T4", o["T"][3], e["T4"]); chk(f"cycle.js {a} wnet", o["wnet"], e["wnet"])
    chk(f"cycle.js {a} eta", o["etaTh"], e["eta"])
best = lambda ec, et: max(((bray(p, 1500, ec, et)["wnet"], p) for p in [1.5 + .25 * i for i in range(235)]))
for got, (w, p) in zip(D["lab"]["argmax"], (best(1, 1), best(.9, .9))): chk("lab argmax PR", got["PR"], p); chk("lab argmax w", got["w"], w)
chk("ideal optimum PR analytic (T3/T1)^(g/(2(g-1)))", D["lab"]["argmax"][0]["PR"], (1500 / 288)**1.75, 0.02)
# ---------------- bypass / area-Mach / nozzle / thrust ----------------
for c in D["lab"]["bypass"]:
    b = c["in"]; m = 50 * (1 + b); Vj = 250 + 120000 / m; A = m / (1.21 * 180); o = c["out"]
    chk(f"bypass {b} Vj", o["Vj"], Vj); chk(f"bypass {b} eta", o["eta"], 2 * 250 / (250 + Vj)); chk(f"bypass {b} D", o["D"], math.sqrt(4 * A / math.pi))
for c in D["lab"]["areaMach"]:
    M = c["in"]; t = 1 + .2 * M * M; chk(f"A/A* {M}", c["out"]["A"], (1 / M) * ((2 / 2.4) * t)**3)
chk("A/A* M=0.5 (lesson 03 WP4: 1.340)", D["lab"]["areaMach"][0]["out"]["A"], 1.340, 1e-3); chk("A/A* M=2 (lesson 03 WP4: 1.688)", D["lab"]["areaMach"][2]["out"]["A"], 1.688, 1e-3)
chk("critical pressure ratio", D["lab"]["NCRIT"], 1.2**3.5)
for c in D["lab"]["nozzle"]:
    r = c["in"]; ch = r >= 1.2**3.5; Me = 1 if ch else math.sqrt(5 * (r**(.4 / 1.4) - 1))
    chk(f"nozzle {r} choked", 1 if c["out"]["choked"] else 0, 1 if ch else 0); chk(f"nozzle {r} Me", c["out"]["Me"], Me)
for c in D["lab"]["thrust"]:
    a = c["in"]; m = a["F"] / (a["Vj"] - a["V0"]); chk(f"thrust {a} m", c["out"]["m"], m); chk(f"thrust {a} eta", c["out"]["eta"], 2 * a["V0"] / (a["V0"] + a["Vj"]))
# ---------------- Lesson 06 single-spool core model ----------------
def core_model(PRc, etaC, T04):
    g, cp, T02, p02, sigmaB, etaB, etaT, LHV = 1.4, 1004, 288.15, 101325, .95, .99, .90, 43e6
    k = (g - 1) / g
    if not (PRc > 1 and 0 < etaC <= 1 and T04 > T02): return {"valid": False}
    T03 = T02 * (1 + (PRc**k - 1) / etaC)
    if T04 <= T03: return {"valid": False}
    p03, p04 = p02 * PRc, p02 * PRc * sigmaB
    den = etaB * LHV - cp * T04
    if den <= 0: return {"valid": False}
    f = cp * (T04 - T03) / den; wc = cp * (T03 - T02)
    T05 = T04 - (T03 - T02) / (1 + f); T05s = T04 - (T04 - T05) / etaT
    if not (T05 > 0 and T05 < T04 and T05s > 0 and T05s < T04): return {"valid": False}
    p05 = p04 * (T05s / T04)**(1 / k); ratio = p05 / p02
    critical = ((g + 1) / 2)**(g / (g - 1))
    return dict(valid=True, T03=T03, p03=p03, p04=p04, f=f, wc=wc,
                wt=(1 + f) * cp * (T04 - T05), T05=T05, T05s=T05s,
                p05=p05, ratio=ratio, critical=critical, choked=ratio >= critical)
for c in D["core"]:
    a, o = c["in"], c["out"]; e = core_model(a["PRc"], a["etaC"], a["T04"]); tag = f"core {a}"
    chk(tag + " valid", 1 if o["valid"] else 0, 1 if e["valid"] else 0)
    for key in ("T03", "p03", "p04", "f", "wc", "wt", "T05", "T05s", "p05", "ratio", "critical"):
        chk(tag + " " + key, o.get(key), e.get(key))
    if o["valid"]:
        chk(tag + " choked", 1 if o["choked"] else 0, 1 if e["choked"] else 0)
# ---------------- Lesson 07 two-stream turbofan momentum model ----------------
def turbofan_model(BPR, V0, Vcore, Vbypass, coreAir=1, f=.02):
    m_core_exit, m_bypass = coreAir * (1 + f), coreAir * BPR
    Fcore = m_core_exit * Vcore - coreAir * V0
    Fbypass = m_bypass * (Vbypass - V0) if BPR > 0 else 0
    thrust = Fcore + Fbypass
    jet = .5 * (m_core_exit * (Vcore**2 - V0**2) + (m_bypass * (Vbypass**2 - V0**2) if BPR > 0 else 0))
    total_air = coreAir * (1 + BPR)
    return dict(valid=True, Fcore=Fcore, Fbypass=Fbypass, thrust=thrust,
                specificThrust=thrust / total_air, usefulPower=thrust * V0,
                jetPower=jet, etaP=(thrust * V0 / jet if jet > 0 else None),
                bypassFraction=BPR / (1 + BPR))
for c in D["turbofan"]:
    a, o = c["in"], c["out"]
    e = turbofan_model(a["BPR"], a["V0"], a["Vcore"], a["Vbypass"])
    tag = f"turbofan {a}"
    chk(tag + " valid", 1 if o["valid"] else 0, 1 if e["valid"] else 0)
    for key in ("Fcore", "Fbypass", "thrust", "specificThrust", "usefulPower", "jetPower", "etaP", "bypassFraction"):
        chk(tag + " " + key, o.get(key), e.get(key))
# ---------------- Lesson 08 turboprop / turboshaft shaft-power bookkeeping ----------------
def turboprop(PshaftKW, engineRPM, gearRatio, gearboxEta, propEta, V0, residualJetN, rotorRPM):
    p = PshaftKW * 1000
    w_engine = 2 * math.pi * engineRPM / 60
    outputRPM = engineRPM / gearRatio
    w_output = 2 * math.pi * outputRPM / 60
    w_rotor = 2 * math.pi * rotorRPM / 60
    gearboxPowerKW = PshaftKW * gearboxEta
    propulsivePowerKW = gearboxPowerKW * propEta
    return dict(valid=True, engineTorqueNm=p / w_engine, outputRPM=outputRPM,
                gearboxPowerKW=gearboxPowerKW, propulsivePowerKW=propulsivePowerKW,
                propTorqueNm=gearboxPowerKW * 1000 / w_output,
                rotorTorqueNm=gearboxPowerKW * 1000 / w_rotor,
                propThrustN=propulsivePowerKW * 1000 / V0,
                netThrustN=propulsivePowerKW * 1000 / V0 + residualJetN)
for c in D["turboprop"]:
    a, o = c["in"], c["out"]
    e = turboprop(**a)
    tag = f"turboprop {a}"
    chk(tag + " valid", 1 if o["valid"] else 0, 1)
    for key in ("engineTorqueNm", "outputRPM", "gearboxPowerKW", "propulsivePowerKW", "propTorqueNm", "rotorTorqueNm", "propThrustN", "netThrustN"):
        chk(tag + " " + key, o.get(key), e[key])
# ---------------- headline numbers quoted in lesson prose ----------------
chk("L00 WP2 fuel-mass effect (kN)", 3 * 500 / 1000, 1.5)
chk("L00 WP2 total thrust (kN)", (303 * 500 - 300 * 200 + 2000 * .5) / 1000, 92.5)
b = bray(12, 1500, .9, .9); chk("L04 eta PR12 real", b["eta"], .4033, 2e-3); chk("L04 wnet PR12 (kJ/kg)", b["wnet"] / 1000, 357.2, 1e-3)
chk("L04 PR=40 real eta (~46%)", bray(40, 1500, .9, .9)["eta"], .458, 3e-3); chk("L04 PR=30 wnet 315.1", bray(30, 1500, .9, .9)["wnet"] / 1000, 315.1, 1e-3)
chk("L04 T3min (K)", 1005 * (288 * (12**(.4 / 1.4) - 1) / .9) / (.9 * 1005 * (1 - 12**(-.4 / 1.4))), 723, 2e-3)
chk("L04 761.1 K isentropic exit at PR 30", 288 * 30**(.4 / 1.4), 761.1, 1e-3)
chk("L09 worked example F/m (604.2)", ramjet(2.5, .9, 1600)["F"], 604.2, 1e-3)
tj = turbojet(8, 1400, 25); chk("L05 F kN (20.19)", tj["thrust"] / 1000, 20.19, 1e-3); chk("L05 pt5/p0 (3.31)", tj["p05"] / 101325, 3.31, 2e-3)
chk("L03 choked mass flow coefficient 0.0404", math.sqrt(1.4 / 287) * (2 / 2.4)**3, 0.0404, 2e-3)
chk("L03 WP5 mdot kg/s (5.42)", 0.04042 * 0.010 * 300000 / math.sqrt(500), 5.42, 2e-3)
if fails:
    print(f"FAIL  {len(fails)} of {n} model comparisons"); [print("  x", f) for f in fails[:25]]; sys.exit(1)
print(f"PASS  {n} independent model comparisons (turbojet, turbofan, turboprop/turboshaft, ramjet, core match, Brayton, lab solvers, lesson prose numbers)")
