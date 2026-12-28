/* Gulf South Drags — Racing 101 Interactive Tools
   Lightweight, dependency-free vanilla JS for:
   1. Interactive Drag Racing Time Slip Reader (/racing-101/how-to-read-a-time-slip/)
   2. Interactive Two-Car Bracket Race Simulator (/racing-101/how-bracket-racing-works/)
   Exposes pure evaluation helpers on window.GSD_RACING101 for automated testing. */
(function (root) {
  'use strict';

  function round3(n) {
    return Math.round(n * 1000) / 1000;
  }

  function fmtSigned(n, digits) {
    var d = digits === undefined ? 3 : digits;
    var v = Number(n);
    if (!Number.isFinite(v)) return '0.000';
    var s = Math.abs(v).toFixed(d);
    if (v < -1e-9) return '-' + s;
    if (v > 1e-9) return '+' + s;
    return s;
  }

  function fmtSec(n, digits) {
    var d = digits === undefined ? 3 : digits;
    var v = Number(n);
    if (!Number.isFinite(v)) return '0.000';
    return v.toFixed(d);
  }

  /* =========================================================================
     PURE BRACKET RACE EVALUATOR (NHRA / IHRA Rules)
     ========================================================================= */
  function evaluateBracketRace(cfg) {
    var leftDial = Number(cfg.leftDial);
    var leftRT = Number(cfg.leftRT);
    var leftET = Number(cfg.leftET);
    var rightDial = Number(cfg.rightDial);
    var rightRT = Number(cfg.rightRT);
    var rightET = Number(cfg.rightET);
    var redRule = cfg.redRule === 'worst' ? 'worst' : 'first';

    var handicap = round3(Math.abs(leftDial - rightDial));
    var slowerLane = 'even';
    var leftOffset = 0;
    var rightOffset = 0;
    if (leftDial > rightDial + 1e-9) {
      slowerLane = 'left';
      rightOffset = handicap;
    } else if (rightDial > leftDial + 1e-9) {
      slowerLane = 'right';
      leftOffset = handicap;
    }

    var leftRed = leftRT < -1e-9;
    var rightRed = rightRT < -1e-9;
    var leftBreakoutAmt = round3(leftDial - leftET);
    var rightBreakoutAmt = round3(rightDial - rightET);
    var leftBreakout = leftBreakoutAmt > 1e-9;
    var rightBreakout = rightBreakoutAmt > 1e-9;

    var leftOverDial = round3(leftET - leftDial);
    var rightOverDial = round3(rightET - rightDial);
    var leftPackage = round3(leftRT + leftOverDial);
    var rightPackage = round3(rightRT + rightOverDial);

    // Total elapsed clock from the first green light (slower car's green) to finish beam
    var leftFinishClock = round3(leftOffset + leftRT + leftET);
    var rightFinishClock = round3(rightOffset + rightRT + rightET);
    var firstToStripe =
      Math.abs(leftFinishClock - rightFinishClock) < 1e-9
        ? 'tie'
        : leftFinishClock < rightFinishClock
          ? 'left'
          : 'right';
    var stripeMargin = round3(Math.abs(leftFinishClock - rightFinishClock));

    var winner = 'tie';
    var outcomeCode = 'clean';
    var headline = '';
    var explanation = '';
    var holeshot = false;

    if (leftRed && rightRed) {
      outcomeCode = 'double_red_light';
      if (redRule === 'first') {
        if (slowerLane === 'left') {
          winner = 'right';
          headline = 'Right Lane Wins — Double Red Light (First Red Rule)';
          explanation =
            'Both drivers left before their green light (Left ' + fmtSigned(leftRT) + 's, Right ' + fmtSigned(rightRT) +
            's). Because Left Lane had the slower dial-in (' + fmtSec(leftDial, 2) +
            's) and its tree dropped ' + fmtSec(handicap, 2) +
            's earlier, Left fouled first chronologically and loses under traditional "first red" rules.';
        } else if (slowerLane === 'right') {
          winner = 'left';
          headline = 'Left Lane Wins — Double Red Light (First Red Rule)';
          explanation =
            'Both drivers left before their green light (Left ' + fmtSigned(leftRT) + 's, Right ' + fmtSigned(rightRT) +
            's). Because Right Lane had the slower dial-in (' + fmtSec(rightDial, 2) +
            's) and left first chronologically, Right committed the first foul and loses under traditional "first red" rules.';
        } else {
          // Equal dial-ins: more negative RT happened earlier in real time
          if (leftRT < rightRT - 1e-9) {
            winner = 'right';
            headline = 'Right Lane Wins — Double Red Light (Earlier Foul)';
            explanation =
              'Both cars shared the same dial-in and both fouled, but Left Lane left earlier before green (' +
              fmtSigned(leftRT) + 's vs. ' + fmtSigned(rightRT) + 's), committing the first red light.';
          } else if (rightRT < leftRT - 1e-9) {
            winner = 'left';
            headline = 'Left Lane Wins — Double Red Light (Earlier Foul)';
            explanation =
              'Both cars shared the same dial-in and both fouled, but Right Lane left earlier before green (' +
              fmtSigned(rightRT) + 's vs. ' + fmtSigned(leftRT) + 's), committing the first red light.';
          } else {
            winner = 'tie';
            headline = 'Dead-Even Double Red Light';
            explanation =
              'Both drivers shared identical dial-ins and identical red-light margins (' + fmtSigned(leftRT) + 's).';
          }
        }
      } else {
        // TruSTART "worst red" rule
        var leftAbs = Math.abs(leftRT);
        var rightAbs = Math.abs(rightRT);
        if (leftAbs > rightAbs + 1e-9) {
          winner = 'right';
          headline = 'Right Lane Wins — Double Red Light (Worst Red / TruSTART)';
          explanation =
            'Under TruSTART ("worst red") timing, both drivers fouled (Left ' + fmtSigned(leftRT) + 's, Right ' +
            fmtSigned(rightRT) + 's), so the worse red light loses regardless of who left first. Left fouled by ' +
            fmtSec(leftAbs) + 's vs. Right\'s ' + fmtSec(rightAbs) + 's.';
        } else if (rightAbs > leftAbs + 1e-9) {
          winner = 'left';
          headline = 'Left Lane Wins — Double Red Light (Worst Red / TruSTART)';
          explanation =
            'Under TruSTART ("worst red") timing, both drivers fouled (Left ' + fmtSigned(leftRT) + 's, Right ' +
            fmtSigned(rightRT) + 's), so the worse red light loses regardless of who left first. Right fouled by ' +
            fmtSec(rightAbs) + 's vs. Left\'s ' + fmtSec(leftAbs) + 's.';
        } else {
          winner = 'tie';
          headline = 'Identical Double Red Light (TruSTART)';
          explanation =
            'Both drivers left early by the exact same ' + fmtSec(leftAbs) + 's margin.';
        }
      }
    } else if (leftRed) {
      winner = 'right';
      outcomeCode = 'red_light';
      headline = 'Right Lane Wins — Left Lane Red-Light Foul';
      explanation =
        'Left Lane left the starting line ' + fmtSec(Math.abs(leftRT)) +
        's before the green light (' + fmtSigned(leftRT) +
        's). A red light ends the race immediately at the starting line' +
        (rightBreakout
          ? ' — even though Right Lane ran under its dial-in down-track, the starting-line foul takes priority.'
          : ', giving Right Lane an automatic round win.');
    } else if (rightRed) {
      winner = 'left';
      outcomeCode = 'red_light';
      headline = 'Left Lane Wins — Right Lane Red-Light Foul';
      explanation =
        'Right Lane left the starting line ' + fmtSec(Math.abs(rightRT)) +
        's before the green light (' + fmtSigned(rightRT) +
        's). A red light ends the race immediately at the starting line' +
        (leftBreakout
          ? ' — even though Left Lane ran under its dial-in down-track, the starting-line foul takes priority.'
          : ', giving Left Lane an automatic round win.');
    } else if (leftBreakout && rightBreakout) {
      outcomeCode = 'double_breakout';
      if (leftBreakoutAmt < rightBreakoutAmt - 1e-9) {
        winner = 'left';
        headline = 'Left Lane Wins — Double Breakout (Least Under Wins)';
        explanation =
          'Both cars ran quicker than their dial-ins: Left broke out by ' + fmtSec(leftBreakoutAmt) +
          's (' + fmtSec(leftET, 3) + ' on a ' + fmtSec(leftDial, 2) +
          ' dial) while Right broke out by ' + fmtSec(rightBreakoutAmt) +
          's (' + fmtSec(rightET, 3) + ' on a ' + fmtSec(rightDial, 2) +
          ' dial). In a double breakout, the driver who stays closer to their dial-in wins.';
      } else if (rightBreakoutAmt < leftBreakoutAmt - 1e-9) {
        winner = 'right';
        headline = 'Right Lane Wins — Double Breakout (Least Under Wins)';
        explanation =
          'Both cars ran quicker than their dial-ins: Right broke out by ' + fmtSec(rightBreakoutAmt) +
          's (' + fmtSec(rightET, 3) + ' on a ' + fmtSec(rightDial, 2) +
          ' dial) while Left broke out by ' + fmtSec(leftBreakoutAmt) +
          's (' + fmtSec(leftET, 3) + ' on a ' + fmtSec(leftDial, 2) +
          ' dial). In a double breakout, the driver who stays closer to their dial-in wins.';
      } else {
        winner = 'tie';
        outcomeCode = 'double_breakout_tie';
        headline = 'Exact Tie — Identical Double Breakout';
        explanation =
          'Both cars broke out by the exact same ' + fmtSec(leftBreakoutAmt) + 's margin.';
      }
    } else if (leftBreakout) {
      winner = 'right';
      outcomeCode = 'breakout';
      headline = 'Right Lane Wins — Left Lane Broke Out';
      explanation =
        'Left Lane ran ' + fmtSec(leftET, 3) + 's on a ' + fmtSec(leftDial, 2) +
        's dial-in — ' + fmtSec(leftBreakoutAmt) + 's too quick' +
        (firstToStripe === 'left' ? ', even though Left reached the finish line first by ' + fmtSec(stripeMargin) + 's' : '') +
        '. Running faster than your dial-in is a breakout loss when your opponent stays above theirs.';
    } else if (rightBreakout) {
      winner = 'left';
      outcomeCode = 'breakout';
      headline = 'Left Lane Wins — Right Lane Broke Out';
      explanation =
        'Right Lane ran ' + fmtSec(rightET, 3) + 's on a ' + fmtSec(rightDial, 2) +
        's dial-in — ' + fmtSec(rightBreakoutAmt) + 's too quick' +
        (firstToStripe === 'right' ? ', even though Right reached the finish line first by ' + fmtSec(stripeMargin) + 's' : '') +
        '. Running faster than your dial-in is a breakout loss when your opponent stays above theirs.';
    } else {
      // Clean run for both lanes — first to the finish beam wins
      if (firstToStripe === 'left') {
        winner = 'left';
        holeshot = leftOverDial > rightOverDial + 1e-9;
        outcomeCode = holeshot ? 'holeshot' : 'clean';
        headline = holeshot
          ? 'Left Lane Wins on a Holeshot by ' + fmtSec(stripeMargin) + 's'
          : 'Left Lane Wins Cleanly by ' + fmtSec(stripeMargin) + 's';
        explanation = holeshot
          ? 'Right Lane ran closer to its dial-in (+' + fmtSec(rightOverDial) + 's vs. Left\'s +' + fmtSec(leftOverDial) +
            's), but Left Lane\'s sharper ' + fmtSec(leftRT) + 's reaction time beat Right\'s ' + fmtSec(rightRT) +
            's start by enough to reach the finish line first by ' + fmtSec(stripeMargin) + 's.'
          : 'Both cars ran clean without breaking out. After the ' + fmtSec(handicap, 2) +
            's handicap start, Left Lane combined a ' + fmtSec(leftRT) + 's reaction time with a ' + fmtSec(leftET, 3) +
            's run (+' + fmtSec(leftOverDial) + 's over dial) to cross first by ' + fmtSec(stripeMargin) + 's.';
      } else if (firstToStripe === 'right') {
        winner = 'right';
        holeshot = rightOverDial > leftOverDial + 1e-9;
        outcomeCode = holeshot ? 'holeshot' : 'clean';
        headline = holeshot
          ? 'Right Lane Wins on a Holeshot by ' + fmtSec(stripeMargin) + 's'
          : 'Right Lane Wins Cleanly by ' + fmtSec(stripeMargin) + 's';
        explanation = holeshot
          ? 'Left Lane ran closer to its dial-in (+' + fmtSec(leftOverDial) + 's vs. Right\'s +' + fmtSec(rightOverDial) +
            's), but Right Lane\'s sharper ' + fmtSec(rightRT) + 's reaction time beat Left\'s ' + fmtSec(leftRT) +
            's start by enough to reach the finish line first by ' + fmtSec(stripeMargin) + 's.'
          : 'Both cars ran clean without breaking out. After the ' + fmtSec(handicap, 2) +
            's handicap start, Right Lane combined a ' + fmtSec(rightRT) + 's reaction time with a ' + fmtSec(rightET, 3) +
            's run (+' + fmtSec(rightOverDial) + 's over dial) to cross first by ' + fmtSec(stripeMargin) + 's.';
      } else {
        winner = 'tie';
        outcomeCode = 'dead_heat';
        headline = 'Dead-Heat Tie at the Finish Line';
        explanation =
          'Both cars combined their handicap, reaction time, and elapsed time to reach the finish beam at the exact same millisecond (' +
          fmtSec(leftFinishClock) + 's).';
      }
    }

    return {
      winner: winner,
      outcomeCode: outcomeCode,
      holeshot: holeshot,
      headline: headline,
      explanation: explanation,
      handicap: handicap,
      slowerLane: slowerLane,
      leftOffset: leftOffset,
      rightOffset: rightOffset,
      leftRed: leftRed,
      rightRed: rightRed,
      leftBreakout: leftBreakout,
      rightBreakout: rightBreakout,
      leftBreakoutAmt: leftBreakout ? leftBreakoutAmt : 0,
      rightBreakoutAmt: rightBreakout ? rightBreakoutAmt : 0,
      leftOverDial: leftOverDial,
      rightOverDial: rightOverDial,
      leftPackage: leftPackage,
      rightPackage: rightPackage,
      leftFinishClock: leftFinishClock,
      rightFinishClock: rightFinishClock,
      firstToStripe: firstToStripe,
      mov: stripeMargin,
    };
  }

  /* =========================================================================
     TIME SLIP SCENARIOS & LINE EXPLANATIONS
     ========================================================================= */
  var SLIP_FIELDS = {
    dial: {
      label: 'Dial-In',
      short: 'DIAL',
      what: 'The elapsed time each driver predicts their car will run in a bracket race (shown as 0.00 in heads-up classes).',
      why: 'In bracket racing, the difference between the two dial-ins sets the starting-line head start. Run quicker than your dial-in and you risk breaking out.',
    },
    rt: {
      label: 'Reaction Time (R/T)',
      short: 'R/T',
      what: 'Elapsed time from the green light turning on until the front tires roll out of the starting-line stage beam.',
      why: '0.000 is mathematically perfect. A negative number (like -0.014) is a red-light foul. Reaction time is NOT included in your car\'s ET — it only decides who leaves first.',
    },
    sixty: {
      label: '60-Foot Time (60\')',
      short: '60\'',
      what: 'How long the car took to cover the first 60 feet from the starting line.',
      why: 'The #1 report card for traction, suspension setup, and starting-line launch. Wheelspin shows up here immediately — and a tenth lost at 60 feet often costs even more by the finish line.',
    },
    threeThirty: {
      label: '330-Foot Time (330\')',
      short: '330\'',
      what: 'Elapsed time from the starting line to the 330-foot beam (halfway to the 1/8-mile mark).',
      why: 'Shows how cleanly the car transitions out of its launch, hits its first shift, and puts early power to the track.',
    },
    eighthEt: {
      label: '1/8-Mile ET (660 ft)',
      short: '1/8 ET',
      what: 'Total elapsed time from breaking the stage beam to crossing the 660-foot finish/split beam.',
      why: 'At 1/8-mile Gulf South tracks (like Holiday, I-22, Baileyton, and Twin City), this is the finish line. At 1/4-mile tracks, it is the halfway checkpoint.',
    },
    eighthMph: {
      label: '1/8-Mile Speed (MPH)',
      short: '1/8 MPH',
      what: 'Average speed measured through a short speed trap just before the 660-foot mark.',
      why: 'Indicates mid-track horsepower and acceleration. Comparing 1/8-mile MPH to 1/8-mile ET helps separate traction issues from engine power.',
    },
    thousand: {
      label: '1,000-Foot Time (1000\')',
      short: '1000\'',
      what: 'Incremental elapsed time at 1,000 feet on a quarter-mile pass.',
      why: 'Used by racers to verify top-end pull and fuel delivery on 1/4-mile tracks (and also serves as the official finish line for NHRA Top Fuel and Funny Car).',
    },
    quarterEt: {
      label: '1/4-Mile ET (1,320 ft)',
      short: '1/4 ET',
      what: 'Total elapsed time from leaving the starting-line stage beam to crossing the 1,320-foot finish line.',
      why: 'Measures how quickly the car covered the strip — completely separate from reaction time. The lower the ET, the quicker the pass.',
    },
    quarterMph: {
      label: '1/4-Mile Trap Speed (MPH)',
      short: '1/4 MPH',
      what: 'Average speed calculated over the final 66-foot timing trap ending at the 1,320-foot finish line.',
      why: 'Trap speed is a horsepower indicator — not who crossed first. A car with higher MPH can still lose if it spun at the start or reacted slowly.',
    },
    mov: {
      label: 'Margin of Victory (MOV) & Win Light',
      short: 'MOV',
      what: 'The time gap between the winning car and the runner-up at the finish beam (or the foul reason if a red light or breakout decided the round).',
      why: 'Explains why the win light turned on in that lane — combining handicap head start, reaction time, elapsed time, and any breakout or red-light rule.',
    },
  };

  var SLIP_SCENARIOS = {
    quarter: {
      holeshot: {
        name: 'Holeshot Win (Faster Car Loses)',
        badge: 'Why the faster car lost',
        summary:
          'Right Lane ran a quicker ET (11.380 vs. 11.420) and higher trap speed (121.6 vs. 118.4 MPH), yet Left Lane turned on the win light by 0.022 seconds. Left Lane\'s 0.014 reaction time beat Right Lane\'s 0.076 start by 0.062 seconds — more than making up for the 0.040-second ET disadvantage.',
        focusField: 'rt',
        winner: 'left',
        movLabel: '0.0220 sec (Holeshot)',
        left: { car: '412', dial: '0.00', rt: '0.014', sixty: '1.622', threeThirty: '4.685', eighthEt: '7.284', eighthMph: '94.82', thousand: '9.512', quarterEt: '11.420', quarterMph: '118.40' },
        right: { car: '708', dial: '0.00', rt: '0.076', sixty: '1.651', threeThirty: '4.670', eighthEt: '7.246', eighthMph: '96.95', thousand: '9.471', quarterEt: '11.380', quarterMph: '121.60' },
      },
      headsup: {
        name: 'Heads-Up Clean Win',
        badge: 'Quicker car wins cleanly',
        summary:
          'In a heads-up run (no dial-in handicap), both cars leave on the same green light. Right Lane combined a sharp 0.028 start with a stronger 60-foot launch (1.518 vs. 1.644) and pulled cleanly away through the 1/4 mile to win by 0.258 seconds.',
        focusField: 'sixty',
        winner: 'right',
        movLabel: '0.2580 sec',
        left: { car: '205', dial: '0.00', rt: '0.041', sixty: '1.644', threeThirty: '4.732', eighthEt: '7.360', eighthMph: '93.70', thousand: '9.625', quarterEt: '11.545', quarterMph: '116.85' },
        right: { car: '919', dial: '0.00', rt: '0.028', sixty: '1.518', threeThirty: '4.560', eighthEt: '7.142', eighthMph: '97.40', thousand: '9.378', quarterEt: '11.300', quarterMph: '120.90' },
      },
      bracket: {
        name: 'Bracket Handicap Win',
        badge: 'Slower car holds off faster car',
        summary:
          'Left Lane dialed 13.80 and got a 2.100-second head start over Right Lane (11.70 dial). Both drivers stayed clean above their dial-ins, and Left Lane\'s 0.019 light + 13.822 run (+0.022 over) held off Right Lane\'s 11.734 (+0.034 over) by 0.025 seconds at the stripe.',
        focusField: 'dial',
        winner: 'left',
        movLabel: '0.0250 sec (2.10s hdcp)',
        left: { car: '118', dial: '13.80', rt: '0.019', sixty: '2.018', threeThirty: '5.792', eighthEt: '8.915', eighthMph: '78.40', thousand: '11.584', quarterEt: '13.822', quarterMph: '98.60' },
        right: { car: '554', dial: '11.70', rt: '0.032', sixty: '1.640', threeThirty: '4.788', eighthEt: '7.460', eighthMph: '92.85', thousand: '9.760', quarterEt: '11.734', quarterMph: '114.20' },
      },
      breakout: {
        name: 'Breakout Loss (Too Quick)',
        badge: 'First to finish, still lost',
        summary:
          'Left Lane reached the finish line first visually, but ran 11.672 on an 11.70 dial-in (-0.028 under). Because Right Lane stayed above its 12.20 dial-in (12.238), Left Lane broke out and handed the win light to Right Lane.',
        focusField: 'quarterEt',
        winner: 'right',
        movLabel: 'Left Breakout (-0.028)',
        left: { car: '331', dial: '11.70', rt: '0.021', sixty: '1.612', threeThirty: '4.748', eighthEt: '7.410', eighthMph: '93.55', thousand: '9.701', quarterEt: '11.672', quarterMph: '115.40' },
        right: { car: '642', dial: '12.20', rt: '0.034', sixty: '1.735', threeThirty: '4.992', eighthEt: '7.768', eighthMph: '89.10', thousand: '10.175', quarterEt: '12.238', quarterMph: '110.25' },
      },
      redlight: {
        name: 'Red-Light Foul Start',
        badge: 'Race lost at the tree',
        summary:
          'Right Lane jumped the green light by 0.014 seconds (printed as -0.014). That red-light foul disqualified Right Lane instantly at the starting line — even though Right ran a quicker 10.945 ET at 124.8 MPH.',
        focusField: 'rt',
        winner: 'left',
        movLabel: 'Right Foul (-0.014 R/T)',
        left: { car: '804', dial: '11.50', rt: '0.036', sixty: '1.628', threeThirty: '4.702', eighthEt: '7.318', eighthMph: '94.15', thousand: '9.564', quarterEt: '11.542', quarterMph: '117.30' },
        right: { car: '277', dial: '10.95', rt: '-0.014', sixty: '1.504', threeThirty: '4.432', eighthEt: '6.924', eighthMph: '99.40', thousand: '9.072', quarterEt: '10.945', quarterMph: '124.80' },
      },
    },
    eighth: {
      holeshot: {
        name: 'Holeshot Win (Faster Car Loses)',
        badge: 'Why the faster car lost',
        summary:
          'Over 1/8 mile (660 ft), Right Lane ran quicker (6.840 vs. 6.875) and faster (101.8 vs. 99.4 MPH), but Left Lane left with a 0.011 light vs. Right\'s 0.068 light and won at the stripe by 0.022 seconds.',
        focusField: 'rt',
        winner: 'left',
        movLabel: '0.0220 sec (Holeshot)',
        left: { car: '412', dial: '0.00', rt: '0.011', sixty: '1.512', threeThirty: '4.402', eighthEt: '6.875', eighthMph: '99.40' },
        right: { car: '708', dial: '0.00', rt: '0.068', sixty: '1.530', threeThirty: '4.384', eighthEt: '6.840', eighthMph: '101.80' },
      },
      headsup: {
        name: 'Heads-Up Clean Win',
        badge: 'Quicker car wins cleanly',
        summary:
          'In 1/8-mile heads-up racing, the first 60 feet carry huge weight. Right Lane\'s 1.448 sixty-foot launch created an immediate lead and carried through 660 feet for a 0.177-second win.',
        focusField: 'sixty',
        winner: 'right',
        movLabel: '0.1770 sec',
        left: { car: '205', dial: '0.00', rt: '0.032', sixty: '1.564', threeThirty: '4.520', eighthEt: '7.042', eighthMph: '96.20' },
        right: { car: '919', dial: '0.00', rt: '0.024', sixty: '1.448', threeThirty: '4.392', eighthEt: '6.873', eighthMph: '99.85' },
      },
      bracket: {
        name: 'Bracket Handicap Win',
        badge: 'Slower car holds off faster car',
        summary:
          'Left Lane (8.60 dial) left 1.750 seconds ahead of Right Lane (6.85 dial). Left Lane cut a 0.015 light and ran 8.618 (+0.018 over) to defeat Right Lane\'s 6.872 (+0.022 over) by 0.018 seconds.',
        focusField: 'dial',
        winner: 'left',
        movLabel: '0.0180 sec (1.75s hdcp)',
        left: { car: '118', dial: '8.60', rt: '0.015', sixty: '1.945', threeThirty: '5.570', eighthEt: '8.618', eighthMph: '80.90' },
        right: { car: '554', dial: '6.85', rt: '0.029', sixty: '1.505', threeThirty: '4.386', eighthEt: '6.872', eighthMph: '99.10' },
      },
      breakout: {
        name: 'Breakout Loss (Too Quick)',
        badge: 'First to finish, still lost',
        summary:
          'Left Lane ran 7.176 on a 7.20 dial-in (-0.024 under). Even though Left reached the 660-foot stripe first, Right Lane stayed clean at 7.526 on a 7.50 dial and took the win.',
        focusField: 'eighthEt',
        winner: 'right',
        movLabel: 'Left Breakout (-0.024)',
        left: { car: '331', dial: '7.20', rt: '0.018', sixty: '1.588', threeThirty: '4.612', eighthEt: '7.176', eighthMph: '94.80' },
        right: { car: '642', dial: '7.50', rt: '0.031', sixty: '1.662', threeThirty: '4.835', eighthEt: '7.526', eighthMph: '91.15' },
      },
      redlight: {
        name: 'Red-Light Foul Start',
        badge: 'Race lost at the tree',
        summary:
          'Right Lane left -0.009 early on the starting line. That red light instantly awarded the round to Left Lane before either car reached the 60-foot cone.',
        focusField: 'rt',
        winner: 'left',
        movLabel: 'Right Foul (-0.009 R/T)',
        left: { car: '804', dial: '7.40', rt: '0.027', sixty: '1.630', threeThirty: '4.742', eighthEt: '7.428', eighthMph: '92.40' },
        right: { car: '277', dial: '6.60', rt: '-0.009', sixty: '1.438', threeThirty: '4.215', eighthEt: '6.594', eighthMph: '103.60' },
      },
    },
  };

  /* =========================================================================
     DOM WIRING — TIME SLIP EXPLORER
     ========================================================================= */
  function initTimeSlipApp() {
    var rootEl = document.querySelector('[data-timeslip-app]');
    if (!rootEl) return;

    var state = { distance: 'quarter', scenario: 'holeshot', field: 'rt' };
    var distBtns = rootEl.querySelectorAll('[data-slip-dist]');
    var scenBtns = rootEl.querySelectorAll('[data-slip-scenario]');
    var rowsEl = rootEl.querySelector('[data-slip-rows]');
    var headerMetaEl = rootEl.querySelector('[data-slip-meta]');
    var leftHeadEl = rootEl.querySelector('[data-slip-left-car]');
    var rightHeadEl = rootEl.querySelector('[data-slip-right-car]');
    var leftWinEl = rootEl.querySelector('[data-slip-left-win]');
    var rightWinEl = rootEl.querySelector('[data-slip-right-win]');
    var badgeEl = rootEl.querySelector('[data-slip-badge]');
    var summaryEl = rootEl.querySelector('[data-slip-summary]');
    var inspTitleEl = rootEl.querySelector('[data-insp-title]');
    var inspValsEl = rootEl.querySelector('[data-insp-values]');
    var inspWhatEl = rootEl.querySelector('[data-insp-what]');
    var inspWhyEl = rootEl.querySelector('[data-insp-why]');

    function fieldRowsFor(dist) {
      var list = [
        ['dial', 'DIAL'],
        ['rt', 'R/T'],
        ['sixty', '60\''],
        ['threeThirty', '330\''],
        ['eighthEt', '1/8'],
        ['eighthMph', 'MPH'],
      ];
      if (dist === 'quarter') {
        list.push(['thousand', '1000\''], ['quarterEt', '1/4'], ['quarterMph', 'MPH']);
      }
      list.push(['mov', 'MOV']);
      return list;
    }

    function renderInspector(sc) {
      var info = SLIP_FIELDS[state.field] || SLIP_FIELDS.rt;
      inspTitleEl.textContent = info.label;
      if (state.field === 'mov') {
        inspValsEl.textContent =
          (sc.winner === 'left' ? 'Winner: Left Lane' : 'Winner: Right Lane') + ' · ' + sc.movLabel;
      } else {
        inspValsEl.textContent =
          'Left Lane: ' + sc.left[state.field] + '   |   Right Lane: ' + sc.right[state.field];
      }
      inspWhatEl.textContent = info.what;
      inspWhyEl.textContent = info.why;
    }

    function render() {
      var sc = SLIP_SCENARIOS[state.distance][state.scenario];
      var rows = fieldRowsFor(state.distance);
      if (!rows.some(function (r) { return r[0] === state.field; })) {
        state.field = sc.focusField;
      }

      distBtns.forEach(function (b) {
        var on = b.getAttribute('data-slip-dist') === state.distance;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      scenBtns.forEach(function (b) {
        var on = b.getAttribute('data-slip-scenario') === state.scenario;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });

      headerMetaEl.textContent =
        (state.distance === 'quarter' ? '1/4-MILE (1,320 FT)' : '1/8-MILE (660 FT)') +
        ' · ' + sc.name.toUpperCase();
      leftHeadEl.textContent = 'LEFT #' + sc.left.car;
      rightHeadEl.textContent = 'RIGHT #' + sc.right.car;
      leftWinEl.hidden = sc.winner !== 'left';
      rightWinEl.hidden = sc.winner !== 'right';
      badgeEl.textContent = sc.badge;
      summaryEl.textContent = sc.summary;

      rowsEl.innerHTML = '';
      rows.forEach(function (pair) {
        var key = pair[0];
        var lbl = pair[1];
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'slip-row' + (key === state.field ? ' is-selected' : '');
        btn.setAttribute('data-slip-field', key);
        btn.setAttribute('aria-pressed', key === state.field ? 'true' : 'false');

        var leftVal = key === 'mov' ? (sc.winner === 'left' ? 'WINNER' : '—') : sc.left[key];
        var rightVal = key === 'mov' ? (sc.winner === 'right' ? 'WINNER' : '—') : sc.right[key];
        if (key === 'mov') {
          btn.innerHTML =
            '<span class="slip-val slip-left">' + leftVal + '</span>' +
            '<span class="slip-lbl">' + lbl + '</span>' +
            '<span class="slip-val slip-right">' + rightVal + '</span>' +
            '<span class="slip-mov-note">' + sc.movLabel + '</span>';
          btn.classList.add('slip-row-mov');
        } else {
          var lClass = key === 'rt' && String(leftVal).indexOf('-') === 0 ? ' is-foul' : '';
          var rClass = key === 'rt' && String(rightVal).indexOf('-') === 0 ? ' is-foul' : '';
          btn.innerHTML =
            '<span class="slip-val slip-left' + lClass + '">' + leftVal + '</span>' +
            '<span class="slip-lbl">' + lbl + '</span>' +
            '<span class="slip-val slip-right' + rClass + '">' + rightVal + '</span>';
        }
        btn.addEventListener('click', function () {
          state.field = key;
          render();
        });
        rowsEl.appendChild(btn);
      });

      renderInspector(sc);
    }

    distBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.distance = b.getAttribute('data-slip-dist');
        state.field = SLIP_SCENARIOS[state.distance][state.scenario].focusField;
        render();
      });
    });

    scenBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.scenario = b.getAttribute('data-slip-scenario');
        state.field = SLIP_SCENARIOS[state.distance][state.scenario].focusField;
        render();
      });
    });

    render();
  }

  /* =========================================================================
     REALISTIC WEB AUDIO API DRAG RACING SOUND SYNTHESIZER
     - Zero external audio files, zero dependencies, unlocks only on user click
     - Dual-lane stereo-panned engines (cammed V8 door car + rear-engine dragster)
     - Synchronized Sportsman tree tones, transbrake rev-up, launch tire bark,
       gear-shift RPM drops, red-light foul buzzer, and slow-motion pitch scaling
     ========================================================================= */
  function createDragAudioEngine() {
    var ctx = null;
    var noiseBuffer = null;
    var distCurve = null;
    var activeRun = null;

    function getAudioCtor() {
      if (typeof window === 'undefined') return null;
      return window.AudioContext || window.webkitAudioContext || null;
    }

    function ensureContext() {
      if (ctx) {
        if (ctx.state === 'suspended') {
          try { ctx.resume(); } catch (e) { /* ignore */ }
        }
        return ctx;
      }
      var Ctor = getAudioCtor();
      if (!Ctor) return null;
      try {
        ctx = new Ctor();
        if (ctx.state === 'suspended') ctx.resume();
      } catch (e) {
        return null;
      }
      // Create reusable 2s white-noise buffer for exhaust air & tire bite
      var len = Math.floor(ctx.sampleRate * 2);
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = noiseBuffer.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      // Soft-clipping wave shaper for warm mechanical exhaust bark
      var samples = 512;
      distCurve = new Float32Array(samples);
      for (var j = 0; j < samples; j++) {
        var x = (j * 2) / samples - 1;
        distCurve[j] = ((3 + 14) * x * 20 * (Math.PI / 180)) / (Math.PI + 14 * Math.abs(x));
      }
      return ctx;
    }

    function makeLaneVoice(c, master, panVal, baseFreq, lopeRate) {
      var osc1 = c.createOscillator();
      var osc2 = c.createOscillator();
      var sub = c.createOscillator();
      var lfo = c.createOscillator();
      var lfoGain = c.createGain();
      var shaper = c.createWaveShaper();
      var filter = c.createBiquadFilter();
      var gain = c.createGain();
      var noise = c.createBufferSource();
      var noiseFilter = c.createBiquadFilter();
      var noiseGain = c.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      sub.type = 'sine';
      osc1.frequency.value = baseFreq;
      osc2.frequency.value = baseFreq * 1.505;
      sub.frequency.value = baseFreq * 0.5;

      // Cam lope modulation at idle
      lfo.type = 'sine';
      lfo.frequency.value = lopeRate;
      lfoGain.gain.value = 3.2;
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);

      shaper.curve = distCurve;
      shaper.oversample = '2x';

      filter.type = 'lowpass';
      filter.frequency.value = 280;
      filter.Q.value = 2.6;

      gain.gain.value = 0.0001;

      noise.buffer = noiseBuffer;
      noise.loop = true;
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.value = 320;
      noiseFilter.Q.value = 1.2;
      noiseGain.gain.value = 0.0001;

      var dest = master;
      if (typeof c.createStereoPanner === 'function') {
        var panner = c.createStereoPanner();
        panner.pan.value = panVal;
        panner.connect(master);
        dest = panner;
      }

      osc1.connect(shaper);
      osc2.connect(shaper);
      sub.connect(filter);
      shaper.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(dest);

      var now = c.currentTime;
      osc1.start(now);
      osc2.start(now);
      sub.start(now);
      lfo.start(now);
      noise.start(now);

      return {
        baseFreq: baseFreq,
        osc1: osc1,
        osc2: osc2,
        sub: sub,
        lfo: lfo,
        lfoGain: lfoGain,
        filter: filter,
        gain: gain,
        noise: noise,
        noiseFilter: noiseFilter,
        noiseGain: noiseGain,
        stop: function (at) {
          [osc1, osc2, sub, lfo, noise].forEach(function (node) {
            try { node.stop(at); } catch (e) { /* ignore */ }
          });
        },
      };
    }

    function playTreePulse(freq, durSec, vol, type) {
      if (!ctx || !activeRun) return;
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(vol, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);
      osc.connect(g);
      g.connect(activeRun.master);
      osc.start(now);
      osc.stop(now + durSec + 0.02);
    }

    function playLaunchBark(panVal, slowScale) {
      if (!ctx || !activeRun || !noiseBuffer) return;
      var now = ctx.currentTime;
      var src = ctx.createBufferSource();
      var bp = ctx.createBiquadFilter();
      var g = ctx.createGain();
      src.buffer = noiseBuffer;
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150 * slowScale, now);
      bp.frequency.exponentialRampToValueAtTime(420 * slowScale, now + 0.16);
      bp.Q.value = 1.8;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.24, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

      var dest = activeRun.master;
      if (typeof ctx.createStereoPanner === 'function') {
        var p = ctx.createStereoPanner();
        p.pan.value = panVal;
        p.connect(activeRun.master);
        dest = p;
      }
      src.connect(bp);
      bp.connect(g);
      g.connect(dest);
      src.start(now);
      src.stop(now + 0.2);
    }

    function stop() {
      if (!activeRun || !ctx) {
        activeRun = null;
        return;
      }
      var run = activeRun;
      activeRun = null;
      var now = ctx.currentTime;
      try {
        run.master.gain.cancelScheduledValues(now);
        run.master.gain.setValueAtTime(Math.max(0.0001, run.master.gain.value), now);
        run.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
      } catch (e) { /* ignore */ }
      run.left.stop(now + 0.09);
      run.right.stop(now + 0.09);
    }

    function startRun(replaySpeed) {
      stop();
      var c = ensureContext();
      if (!c) return false;
      var master = c.createGain();
      var now = c.currentTime;
      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(0.22, now + 0.08);
      master.connect(c.destination);

      var slowScale = replaySpeed < 1 ? 0.78 : 1.0;
      activeRun = {
        master: master,
        slowScale: slowScale,
        left: makeLaneVoice(c, master, -0.38, 46 * slowScale, 6.4 * slowScale),
        right: makeLaneVoice(c, master, 0.38, 58 * slowScale, 7.8 * slowScale),
        fired: {},
      };
      return true;
    }

    function rpmProfile(side, raw, relToGreen, isRed, launched) {
      // Staged idle -> transbrake load on A1 -> WOT acceleration with crisp gear shifts -> top-end lift
      if (!launched) {
        if (relToGreen >= -1.5) {
          var loadFrac = Math.max(0, Math.min(1, (relToGreen + 1.5) / 1.1));
          return {
            mult: 1.0 + loadFrac * (side === 'left' ? 1.15 : 1.35),
            cutoff: 270 + loadFrac * 560,
            gain: 0.22 + loadFrac * 0.24,
            noise: 0.03 + loadFrac * 0.08,
            lope: 3.2 * (1 - loadFrac * 0.85),
          };
        }
        return { mult: 1.0, cutoff: 260, gain: 0.18, noise: 0.025, lope: 3.2 };
      }

      if (raw >= 1.0) {
        return { mult: 1.45, cutoff: 340, gain: 0.14, noise: 0.04, lope: 0.8 };
      }

      // Authentic gear-shift sawtooth RPM curve
      var gearMult;
      if (side === 'left') {
        // 3-speed bracket door car (shifts at 0.24 and 0.58)
        if (raw < 0.24) gearMult = 2.3 + (raw / 0.24) * 1.55;
        else if (raw < 0.58) gearMult = 2.75 + ((raw - 0.24) / 0.34) * 1.45;
        else gearMult = 3.05 + ((raw - 0.58) / 0.42) * 1.35;
      } else {
        // 2-speed Powerglide bracket dragster (shifts at 0.40)
        if (raw < 0.40) gearMult = 2.55 + (raw / 0.40) * 1.95;
        else gearMult = 3.2 + ((raw - 0.40) / 0.60) * 1.65;
      }

      // Slight red-light lift-off feel? Keep full pull so user hears real pass, slight taper near finish
      var distanceTaper = 1.0 - raw * 0.28;
      return {
        mult: gearMult,
        cutoff: (1350 + raw * 900) * distanceTaper,
        gain: (0.48 + (isRed ? -0.06 : 0)) * distanceTaper,
        noise: (0.16 + raw * 0.06) * distanceTaper,
        lope: 0.2,
      };
    }

    function updateFrame(simTime, cfg, res, lRaw, rRaw, lTree, rTree) {
      if (!activeRun || !ctx) return;
      var now = ctx.currentTime;
      var s = activeRun.slowScale;

      var lanes = [
        { side: 'left', voice: activeRun.left, raw: lRaw, offset: res.leftOffset, rt: cfg.leftRT, red: res.leftRed, tree: lTree, pan: -0.38 },
        { side: 'right', voice: activeRun.right, raw: rRaw, offset: res.rightOffset, rt: cfg.rightRT, red: res.rightRed, tree: rTree, pan: 0.38 },
      ];

      lanes.forEach(function (ln) {
        var rel = simTime - ln.offset;
        var launched = simTime >= (ln.offset + ln.rt);
        var p = rpmProfile(ln.side, ln.raw, rel, ln.red, launched);
        var f = ln.voice.baseFreq * p.mult;

        ln.voice.osc1.frequency.setTargetAtTime(f, now, 0.025);
        ln.voice.osc2.frequency.setTargetAtTime(f * 1.505, now, 0.025);
        ln.voice.sub.frequency.setTargetAtTime(f * 0.5, now, 0.025);
        ln.voice.lfoGain.gain.setTargetAtTime(p.lope, now, 0.03);
        ln.voice.filter.frequency.setTargetAtTime(Math.max(180, p.cutoff * s), now, 0.03);
        ln.voice.gain.gain.setTargetAtTime(Math.max(0.0001, p.gain), now, 0.03);
        ln.voice.noiseFilter.frequency.setTargetAtTime(Math.max(220, (350 + p.mult * 260) * s), now, 0.03);
        ln.voice.noiseGain.gain.setTargetAtTime(Math.max(0.0001, p.noise), now, 0.03);

        // One-shot tree cues & launch tire bark
        ['a1', 'a2', 'a3'].forEach(function (bulbKey) {
          var id = ln.side + '-' + bulbKey;
          if (ln.tree[bulbKey] && !activeRun.fired[id]) {
            activeRun.fired[id] = true;
            playTreePulse(560 * s, 0.045, 0.14, 'triangle');
          }
        });
        if (ln.tree.grn && !activeRun.fired[ln.side + '-grn']) {
          activeRun.fired[ln.side + '-grn'] = true;
          playTreePulse(860 * s, 0.075, 0.16, 'triangle');
        }
        if (ln.tree.red && !activeRun.fired[ln.side + '-red']) {
          activeRun.fired[ln.side + '-red'] = true;
          playTreePulse(155 * s, 0.24, 0.26, 'sawtooth');
        }
        if (launched && !activeRun.fired[ln.side + '-launch']) {
          activeRun.fired[ln.side + '-launch'] = true;
          playLaunchBark(ln.pan, s);
        }
      });
    }

    return {
      unlock: ensureContext,
      startRun: startRun,
      updateFrame: updateFrame,
      stop: stop,
    };
  }

  /* =========================================================================
     DOM WIRING — TWO-CAR BRACKET RACE SIMULATOR
     ========================================================================= */
  var BRACKET_PRESETS = {
    textbook: { leftDial: 12.50, leftRT: 0.022, leftET: 12.52, rightDial: 10.80, rightRT: 0.031, rightET: 10.83, redRule: 'first' },
    holeshot: { leftDial: 11.40, leftRT: 0.012, leftET: 11.44, rightDial: 10.20, rightRT: 0.055, rightET: 10.21, redRule: 'first' },
    breakout: { leftDial: 11.70, leftRT: 0.018, leftET: 11.67, rightDial: 12.40, rightRT: 0.035, rightET: 12.43, redRule: 'first' },
    doubleBreakout: { leftDial: 11.50, leftRT: 0.025, leftET: 11.49, rightDial: 10.60, rightRT: 0.020, rightET: 10.56, redRule: 'first' },
    redLight: { leftDial: 12.10, leftRT: -0.008, leftET: 12.12, rightDial: 10.90, rightRT: 0.030, rightET: 10.87, redRule: 'first' },
    doubleRed: { leftDial: 12.40, leftRT: -0.004, leftET: 12.42, rightDial: 10.80, rightRT: -0.022, rightET: 10.83, redRule: 'first' },
  };

  function initBracketSim() {
    var rootEl = document.querySelector('[data-bracket-sim]');
    if (!rootEl) return;

    var inputs = {
      leftDial: rootEl.querySelector('#bs-left-dial'),
      leftRT: rootEl.querySelector('#bs-left-rt'),
      leftET: rootEl.querySelector('#bs-left-et'),
      rightDial: rootEl.querySelector('#bs-right-dial'),
      rightRT: rootEl.querySelector('#bs-right-rt'),
      rightET: rootEl.querySelector('#bs-right-et'),
    };
    var outputs = {
      leftDial: rootEl.querySelector('[data-out="leftDial"]'),
      leftRT: rootEl.querySelector('[data-out="leftRT"]'),
      leftET: rootEl.querySelector('[data-out="leftET"]'),
      rightDial: rootEl.querySelector('[data-out="rightDial"]'),
      rightRT: rootEl.querySelector('[data-out="rightRT"]'),
      rightET: rootEl.querySelector('[data-out="rightET"]'),
    };
    var redRuleBtns = rootEl.querySelectorAll('[data-red-rule]');
    var presetBtns = rootEl.querySelectorAll('[data-bracket-preset]');
    var speedBtns = rootEl.querySelectorAll('[data-sim-speed]');
    var audioBtn = rootEl.querySelector('[data-sim-audio]');
    var audioLabelEl = rootEl.querySelector('[data-sim-audio-label]');
    var replayBtn = rootEl.querySelector('[data-bracket-replay]');

    var verdictBox = rootEl.querySelector('[data-bs-verdict]');
    var headlineEl = rootEl.querySelector('[data-bs-headline]');
    var explainEl = rootEl.querySelector('[data-bs-explain]');
    var hdcpEl = rootEl.querySelector('[data-bs-handicap]');
    var leftStatEl = rootEl.querySelector('[data-bs-left-stat]');
    var rightStatEl = rootEl.querySelector('[data-bs-right-stat]');
    var movEl = rootEl.querySelector('[data-bs-mov]');

    var phaseEl = rootEl.querySelector('[data-bs-phase]');
    var clockEl = rootEl.querySelector('[data-bs-clock]');
    var hdcpPillEl = rootEl.querySelector('[data-bs-hdcp-pill]');

    var leftLaneEl = rootEl.querySelector('[data-track-lane="left"]');
    var rightLaneEl = rootEl.querySelector('[data-track-lane="right"]');
    var leftCarEl = rootEl.querySelector('[data-car="left"]');
    var rightCarEl = rootEl.querySelector('[data-car="right"]');
    var leftSmokeEl = rootEl.querySelector('[data-smoke="left"]');
    var rightSmokeEl = rootEl.querySelector('[data-smoke="right"]');

    var boards = {
      left: {
        box: rootEl.querySelector('[data-board="left"]'),
        dial: rootEl.querySelector('[data-sb-dial="left"]'),
        rt: rootEl.querySelector('[data-sb-rt="left"]'),
        et: rootEl.querySelector('[data-sb-et="left"]'),
        win: rootEl.querySelector('[data-win-beacon="left"]'),
        status: rootEl.querySelector('[data-board-status="left"]'),
      },
      right: {
        box: rootEl.querySelector('[data-board="right"]'),
        dial: rootEl.querySelector('[data-sb-dial="right"]'),
        rt: rootEl.querySelector('[data-sb-rt="right"]'),
        et: rootEl.querySelector('[data-sb-et="right"]'),
        win: rootEl.querySelector('[data-win-beacon="right"]'),
        status: rootEl.querySelector('[data-board-status="right"]'),
      },
    };

    var bulbs = {};
    ['left', 'right'].forEach(function (side) {
      bulbs[side] = {
        pre: rootEl.querySelector('[data-bulb="' + side + '-pre"]'),
        stg: rootEl.querySelector('[data-bulb="' + side + '-stg"]'),
        a1: rootEl.querySelector('[data-bulb="' + side + '-a1"]'),
        a2: rootEl.querySelector('[data-bulb="' + side + '-a2"]'),
        a3: rootEl.querySelector('[data-bulb="' + side + '-a3"]'),
        grn: rootEl.querySelector('[data-bulb="' + side + '-grn"]'),
        red: rootEl.querySelector('[data-bulb="' + side + '-red"]'),
      };
    });

    var redRule = 'first';
    var replaySpeed = 1;
    var soundEnabled = true;
    var audioEngine = createDragAudioEngine();
    var animFrame = null;
    var lastFinalFracs = { left: 1, right: 1 };

    function readConfig() {
      return {
        leftDial: parseFloat(inputs.leftDial.value),
        leftRT: parseFloat(inputs.leftRT.value),
        leftET: parseFloat(inputs.leftET.value),
        rightDial: parseFloat(inputs.rightDial.value),
        rightRT: parseFloat(inputs.rightRT.value),
        rightET: parseFloat(inputs.rightET.value),
        redRule: redRule,
      };
    }

    function setBulb(el, on) {
      if (el) el.classList.toggle('is-lit', !!on);
    }

    function setTreeLane(side, opts) {
      var b = bulbs[side];
      if (!b) return;
      setBulb(b.pre, opts.pre);
      setBulb(b.stg, opts.stg);
      setBulb(b.a1, opts.a1);
      setBulb(b.a2, opts.a2);
      setBulb(b.a3, opts.a3);
      setBulb(b.grn, opts.grn);
      setBulb(b.red, opts.red);
    }

    function laneTravelPx(laneEl, carEl) {
      if (!laneEl || !carEl) return 220;
      var laneW = laneEl.clientWidth || 300;
      var carW = carEl.offsetWidth || 84;
      // Car starts at left: 10px, finish beam is at right: 6%
      var startX = 10;
      var finishX = laneW * 0.94;
      return Math.max(40, finishX - carW - startX);
    }

    function setCarFrac(side, frac) {
      var clamped = Math.max(0, Math.min(1.03, frac));
      var laneEl = side === 'left' ? leftLaneEl : rightLaneEl;
      var carEl = side === 'left' ? leftCarEl : rightCarEl;
      if (!carEl) return;
      var travel = laneTravelPx(laneEl, carEl);
      carEl.style.transform = 'translate3d(' + (clamped * travel).toFixed(1) + 'px, -50%, 0)';
    }

    function setLaunchSmoke(side, active) {
      var el = side === 'left' ? leftSmokeEl : rightSmokeEl;
      if (el) el.classList.toggle('is-active', !!active);
    }

    function fmtBoardRT(rt) {
      if (rt < -1e-9) return '-' + Math.abs(rt).toFixed(3);
      return '.' + rt.toFixed(3).split('.')[1];
    }

    function computeFinalFracs(cfg, res) {
      // Exact kinematic position when the first car breaks the finish beam
      var firstFinish = Math.min(res.leftFinishClock, res.rightFinishClock);
      var lStart = res.leftOffset + cfg.leftRT;
      var rStart = res.rightOffset + cfg.rightRT;
      var lRaw = Math.max(0, Math.min(1, (firstFinish - lStart) / Math.max(0.5, cfg.leftET)));
      var rRaw = Math.max(0, Math.min(1, (firstFinish - rStart) / Math.max(0.5, cfg.rightET)));
      // Progressive drag acceleration exponent (~1.68 matches 60'/330'/660' real kinematics)
      var lPos = Math.pow(lRaw, 1.68);
      var rPos = Math.pow(rRaw, 1.68);
      if (res.firstToStripe === 'left') lPos = 1;
      else if (res.firstToStripe === 'right') rPos = 1;
      return { left: lPos, right: rPos };
    }

    function updateBoardsFinal(cfg, res) {
      ['left', 'right'].forEach(function (side) {
        var b = boards[side];
        var isWin = res.winner === side;
        var isRed = side === 'left' ? res.leftRed : res.rightRed;
        var isBO = side === 'left' ? res.leftBreakout : res.rightBreakout;
        var dial = side === 'left' ? cfg.leftDial : cfg.rightDial;
        var rt = side === 'left' ? cfg.leftRT : cfg.rightRT;
        var et = side === 'left' ? cfg.leftET : cfg.rightET;
        var boAmt = side === 'left' ? res.leftBreakoutAmt : res.rightBreakoutAmt;
        var overAmt = side === 'left' ? res.leftOverDial : res.rightOverDial;

        if (b.dial) b.dial.textContent = fmtSec(dial, 2);
        if (b.rt) {
          b.rt.textContent = fmtBoardRT(rt);
          b.rt.classList.toggle('is-foul', isRed);
          b.rt.classList.toggle('is-sharp', !isRed && rt <= 0.025);
        }
        if (b.et) {
          b.et.textContent = fmtSec(et, 3);
          b.et.classList.toggle('is-foul', isBO);
        }
        if (b.win) b.win.classList.toggle('is-lit', isWin);
        if (b.box) {
          b.box.classList.toggle('is-winner', isWin);
          b.box.classList.toggle('is-foul-lane', !isWin && (isRed || isBO));
        }
        if (b.status) {
          if (isRed) b.status.textContent = 'RED LIGHT (' + fmtSigned(rt) + ')';
          else if (isBO) b.status.textContent = 'BREAKOUT (-' + fmtSec(boAmt) + ')';
          else if (isWin && res.holeshot) b.status.textContent = 'HOLESHOT WINNER';
          else if (isWin) b.status.textContent = 'WINNER (+' + fmtSec(overAmt) + ' OVER)';
          else b.status.textContent = '+' + fmtSec(overAmt) + ' OVER DIAL';
        }
      });
    }

    function showFinalState(cfg, res) {
      if (animFrame) {
        cancelAnimationFrame(animFrame);
        animFrame = null;
      }
      audioEngine.stop();
      lastFinalFracs = computeFinalFracs(cfg, res);
      setCarFrac('left', lastFinalFracs.left);
      setCarFrac('right', lastFinalFracs.right);
      setLaunchSmoke('left', false);
      setLaunchSmoke('right', false);

      setTreeLane('left', { pre: true, stg: true, a1: false, a2: false, a3: false, grn: !res.leftRed, red: res.leftRed });
      setTreeLane('right', { pre: true, stg: true, a1: false, a2: false, a3: false, grn: !res.rightRed, red: res.rightRed });
      updateBoardsFinal(cfg, res);

      if (phaseEl) {
        phaseEl.textContent = 'FINAL';
        phaseEl.className = 'sim-phase-pill is-final';
      }
      if (clockEl) {
        clockEl.textContent = fmtSec(Math.min(res.leftFinishClock, res.rightFinishClock), 3) + 's';
      }
    }

    function evaluateTreeAtTime(simTime, greenTime, rt, isRed) {
      // Sportsman 0.500s sequential countdown: A1 at -1.5s, A2 at -1.0s, A3 at -0.5s, Green at 0.0s
      var launchTime = greenTime + rt;
      var rel = simTime - greenTime;
      var leftBeam = simTime >= launchTime;
      return {
        pre: !leftBeam,
        stg: !leftBeam,
        a1: rel >= -1.5 && rel < -1.0,
        a2: rel >= -1.0 && rel < -0.5,
        a3: rel >= -0.5 && rel < 0.0 && !(isRed && leftBeam),
        grn: !isRed && rel >= 0.0,
        red: isRed && leftBeam,
      };
    }

    function runReplay(cfg, res) {
      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced || typeof window.requestAnimationFrame !== 'function') {
        showFinalState(cfg, res);
        return;
      }
      if (animFrame) cancelAnimationFrame(animFrame);
      if (soundEnabled) {
        audioEngine.startRun(replaySpeed);
      } else {
        audioEngine.stop();
      }

      // Start clock before slower car's first amber (-1.50s) so staging & full Sportsman tree play smoothly
      var startSim = -1.95;
      var endSim = Math.max(res.leftFinishClock, res.rightFinishClock) + 0.12;
      var simSpan = Math.max(2.5, endSim - startSim);

      // 1x Broadcast compresses full tree + pass into ~3.6s; 0.4x Slow-Mo plays 2.5x slower (~9.0s)
      var baseDurationMs = 3600;
      var animDurationMs = Math.round(baseDurationMs / replaySpeed);
      var startTs = null;

      // Reset scoreboards for live broadcast reveal
      ['left', 'right'].forEach(function (side) {
        var b = boards[side];
        var dial = side === 'left' ? cfg.leftDial : cfg.rightDial;
        if (b.dial) b.dial.textContent = fmtSec(dial, 2);
        if (b.rt) { b.rt.textContent = '---'; b.rt.classList.remove('is-foul', 'is-sharp'); }
        if (b.et) { b.et.textContent = '---'; b.et.classList.remove('is-foul'); }
        if (b.win) b.win.classList.remove('is-lit');
        if (b.box) b.box.classList.remove('is-winner', 'is-foul-lane');
        if (b.status) b.status.textContent = 'STAGED';
      });
      setCarFrac('left', 0);
      setCarFrac('right', 0);

      function step(ts) {
        if (!startTs) startTs = ts;
        var frac = Math.min(1, (ts - startTs) / animDurationMs);
        var simTime = startSim + frac * simSpan;

        // Live phase & clock HUD
        if (phaseEl) {
          if (simTime < -1.5) {
            phaseEl.textContent = 'STAGED';
            phaseEl.className = 'sim-phase-pill is-staged';
          } else if (simTime < 0) {
            phaseEl.textContent = 'COUNTDOWN';
            phaseEl.className = 'sim-phase-pill is-countdown';
          } else {
            phaseEl.textContent = replaySpeed < 1 ? 'SLOW-MO' : 'RACING';
            phaseEl.className = 'sim-phase-pill is-racing';
          }
        }
        if (clockEl) {
          clockEl.textContent = (simTime < 0 ? '0.000' : fmtSec(simTime, 3)) + 's';
        }

        // Independent synchronized Sportsman trees (real handicap offset!)
        var lTree = evaluateTreeAtTime(simTime, res.leftOffset, cfg.leftRT, res.leftRed);
        var rTree = evaluateTreeAtTime(simTime, res.rightOffset, cfg.rightRT, res.rightRed);
        setTreeLane('left', lTree);
        setTreeLane('right', rTree);

        // Progressive drag acceleration kinematics (u^1.68)
        var lLaunch = res.leftOffset + cfg.leftRT;
        var rLaunch = res.rightOffset + cfg.rightRT;
        var lRaw = simTime <= lLaunch ? 0 : Math.min(1, (simTime - lLaunch) / Math.max(0.5, cfg.leftET));
        var rRaw = simTime <= rLaunch ? 0 : Math.min(1, (simTime - rLaunch) / Math.max(0.5, cfg.rightET));

        setCarFrac('left', Math.pow(lRaw, 1.68));
        setCarFrac('right', Math.pow(rRaw, 1.68));
        setLaunchSmoke('left', lRaw > 0 && lRaw < 0.14);
        setLaunchSmoke('right', rRaw > 0 && rRaw < 0.14);

        if (soundEnabled) {
          audioEngine.updateFrame(simTime, cfg, res, lRaw, rRaw, lTree, rTree);
        }

        // Progressive live scoreboard reveals (R/T on launch, ET at stripe)
        if (simTime >= lLaunch && boards.left.rt) {
          boards.left.rt.textContent = fmtBoardRT(cfg.leftRT);
          boards.left.rt.classList.toggle('is-foul', res.leftRed);
          boards.left.rt.classList.toggle('is-sharp', !res.leftRed && cfg.leftRT <= 0.025);
          if (boards.left.status && simTime < res.leftFinishClock) {
            boards.left.status.textContent = res.leftRed ? 'RED FOUL!' : 'UNDERWAY';
          }
        }
        if (simTime >= rLaunch && boards.right.rt) {
          boards.right.rt.textContent = fmtBoardRT(cfg.rightRT);
          boards.right.rt.classList.toggle('is-foul', res.rightRed);
          boards.right.rt.classList.toggle('is-sharp', !res.rightRed && cfg.rightRT <= 0.025);
          if (boards.right.status && simTime < res.rightFinishClock) {
            boards.right.status.textContent = res.rightRed ? 'RED FOUL!' : 'UNDERWAY';
          }
        }
        if (simTime >= res.leftFinishClock && boards.left.et) {
          boards.left.et.textContent = fmtSec(cfg.leftET, 3);
          boards.left.et.classList.toggle('is-foul', res.leftBreakout);
        }
        if (simTime >= res.rightFinishClock && boards.right.et) {
          boards.right.et.textContent = fmtSec(cfg.rightET, 3);
          boards.right.et.classList.toggle('is-foul', res.rightBreakout);
        }

        if (frac < 1) {
          animFrame = requestAnimationFrame(step);
        } else {
          animFrame = null;
          showFinalState(cfg, res);
        }
      }
      animFrame = requestAnimationFrame(step);
    }

    function render(shouldAnimate) {
      var cfg = readConfig();
      outputs.leftDial.textContent = fmtSec(cfg.leftDial, 2) + 's';
      outputs.leftRT.textContent = fmtSigned(cfg.leftRT, 3) + 's';
      outputs.leftET.textContent = fmtSec(cfg.leftET, 2) + 's';
      outputs.rightDial.textContent = fmtSec(cfg.rightDial, 2) + 's';
      outputs.rightRT.textContent = fmtSigned(cfg.rightRT, 3) + 's';
      outputs.rightET.textContent = fmtSec(cfg.rightET, 2) + 's';

      redRuleBtns.forEach(function (b) {
        var on = b.getAttribute('data-red-rule') === redRule;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      speedBtns.forEach(function (b) {
        var on = parseFloat(b.getAttribute('data-sim-speed')) === replaySpeed;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });

      var res = evaluateBracketRace(cfg);
      verdictBox.setAttribute('data-winner', res.winner);
      headlineEl.textContent = res.headline;
      explainEl.textContent = res.explanation;

      if (res.slowerLane === 'left') {
        hdcpEl.textContent = 'Left leaves ' + fmtSec(res.handicap, 2) + 's first';
        if (hdcpPillEl) hdcpPillEl.textContent = 'LEFT +' + fmtSec(res.handicap, 2) + 's HEAD START';
      } else if (res.slowerLane === 'right') {
        hdcpEl.textContent = 'Right leaves ' + fmtSec(res.handicap, 2) + 's first';
        if (hdcpPillEl) hdcpPillEl.textContent = 'RIGHT +' + fmtSec(res.handicap, 2) + 's HEAD START';
      } else {
        hdcpEl.textContent = '0.00s (Heads-up start)';
        if (hdcpPillEl) hdcpPillEl.textContent = 'HEADS-UP START';
      }

      var leftFlag = res.leftRed
        ? 'RED LIGHT (' + fmtSigned(cfg.leftRT) + ')'
        : res.leftBreakout
          ? 'BREAKOUT (-' + fmtSec(res.leftBreakoutAmt) + ')'
          : '+' + fmtSec(res.leftOverDial) + ' over dial · pkg ' + fmtSec(res.leftPackage);
      var rightFlag = res.rightRed
        ? 'RED LIGHT (' + fmtSigned(cfg.rightRT) + ')'
        : res.rightBreakout
          ? 'BREAKOUT (-' + fmtSec(res.rightBreakoutAmt) + ')'
          : '+' + fmtSec(res.rightOverDial) + ' over dial · pkg ' + fmtSec(res.rightPackage);

      leftStatEl.textContent = leftFlag;
      rightStatEl.textContent = rightFlag;
      movEl.textContent =
        res.outcomeCode === 'clean' || res.outcomeCode === 'holeshot'
          ? fmtSec(res.mov) + 's at stripe'
          : res.outcomeCode.replace(/_/g, ' ');

      if (shouldAnimate) {
        runReplay(cfg, res);
      } else {
        showFinalState(cfg, res);
      }
    }

    Object.keys(inputs).forEach(function (k) {
      if (!inputs[k]) return;
      inputs[k].addEventListener('input', function () {
        presetBtns.forEach(function (b) { b.classList.remove('is-active'); });
        render(false);
      });
    });

    redRuleBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        redRule = b.getAttribute('data-red-rule');
        render(false);
      });
    });

    speedBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        replaySpeed = parseFloat(b.getAttribute('data-sim-speed')) || 1;
        if (soundEnabled) audioEngine.unlock();
        render(true);
      });
    });

    if (audioBtn) {
      audioBtn.addEventListener('click', function () {
        soundEnabled = !soundEnabled;
        audioBtn.classList.toggle('is-active', soundEnabled);
        audioBtn.setAttribute('aria-pressed', soundEnabled ? 'true' : 'false');
        if (audioLabelEl) audioLabelEl.textContent = soundEnabled ? 'Sound: On' : 'Muted';
        if (soundEnabled) {
          audioEngine.unlock();
        } else {
          audioEngine.stop();
        }
      });
    }

    presetBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-bracket-preset');
        var p = BRACKET_PRESETS[key];
        if (!p) return;
        inputs.leftDial.value = p.leftDial;
        inputs.leftRT.value = p.leftRT;
        inputs.leftET.value = p.leftET;
        inputs.rightDial.value = p.rightDial;
        inputs.rightRT.value = p.rightRT;
        inputs.rightET.value = p.rightET;
        presetBtns.forEach(function (x) { x.classList.toggle('is-active', x === b); });
        if (soundEnabled) audioEngine.unlock();
        render(true);
      });
    });

    if (replayBtn) {
      replayBtn.addEventListener('click', function () {
        if (soundEnabled) audioEngine.unlock();
        render(true);
      });
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) audioEngine.stop();
    });

    window.addEventListener('resize', function () {
      if (!animFrame) {
        setCarFrac('left', lastFinalFracs.left);
        setCarFrac('right', lastFinalFracs.right);
      }
    });

    render(false);
  }

  root.GSD_RACING101 = {
    evaluateBracketRace: evaluateBracketRace,
    createDragAudioEngine: createDragAudioEngine,
    SLIP_SCENARIOS: SLIP_SCENARIOS,
    SLIP_FIELDS: SLIP_FIELDS,
    BRACKET_PRESETS: BRACKET_PRESETS,
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        initTimeSlipApp();
        initBracketSim();
      });
    } else {
      initTimeSlipApp();
      initBracketSim();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
