/**
 * The JjEL texts of the drone fixture (`frontend/scripts/probe/dcn-drone-fixture.ts:245-308`, R-DCN-19),
 * transcribed: the probe builds them from template literals, which a scan of string literals cannot read.
 * The Alert invariants in the form the fixture stores (`firstSingle`, log entry of P-2026-11-06-2335).
 */

const sensor = (cls: string, attr: string) => `self.ownedSensors.first(s => s.classifier.name == '${cls}').${attr}`;
const W = sensor('WindSensor', 'speed');
const T = sensor('TempSensor', 'value');
const H = sensor('HumiditySensor', 'relative');
const R = sensor('RainSensor', 'intensity');

/** The chapter's spelling, `&&` and `||`, as the fixture writes it before `spell`. */
export const ALERT_CHAPTER = {
    Safe: `${W} <= 8 && ${T} >= 0 && ${T} <= 35 && ${H} <= 60 && ${R} == 0`,
    Moderate: `${W} > 8 && ${W} <= 12 && ${T} >= -5 && ${T} <= 35 && ${H} <= 80 && ${R} <= 2`,
    Adverse: `${W} > 12 && (${T} < -5 || ${T} > 35) && ${H} > 80 && ${R} > 2`,
};
const spell = (t: string) => t.replace(/&&/g, 'and').replace(/\|\|/g, 'or');
export const ALERT_JJEL = {
    Safe: spell(ALERT_CHAPTER.Safe),
    Moderate: spell(ALERT_CHAPTER.Moderate),
    Adverse: spell(ALERT_CHAPTER.Adverse),
};

/** The seven invariants: the four Mode classes and the three Alert classes. */
export const INVARIANTS = {
    Charging: 'self.distance == 0 and self.speed == 0 and self.battery < 100',
    Ready: 'self.distance == 0 and self.speed == 0 and self.battery == 100',
    Flying: 'self.battery > 0 and self.speed > 0',
    Empty: 'self.battery == 0',
    ...ALERT_JJEL,
};

/** Operation and monitor bodies, one action per text. */
export const BODIES = {
    charge: ['self.battery := self.battery + 1'],
    takeOff: ['self.speed := 1'],
    rampUp: ['self.speed := self.speed + 1', 'self.power := self.power + 1'],
    rampDown: ['self.speed := self.speed - 1', 'self.power := self.power - 1'],
    drain: ['self.battery := self.battery - 1', 'self.distance := self.distance + self.speed'],
    injectFailure: ['self.status := SensorStatus.Fault'],
    reset: ['self.status := SensorStatus.OK'],
};

/** The properties and the parse-form measures of the fixture (lines 306-308, 945-956). */
export const OTHER_TEXTS = [
    'self.speed <= self.vmax', 'self.battery < 20', 'self.speed == 0',
    '(self.speed < -5 or self.speed > 35)',
    'self.[battery] := self.[battery] + 1', "self.status := 'Fault'",
];
