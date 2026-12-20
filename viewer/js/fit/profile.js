// The part of the Garmin FIT profile (21.221) that the export reads: names, scales and types of the native
// fields of five messages. Every other message and field is skipped. The numbers come from the official SDK.

export const DATE_TIME = 'date_time';
export const SPORT = 'sport';

export const SESSION = 18;
export const LAP = 19;
export const RECORD = 20;
export const FIELD_DESCRIPTION = 206;
export const DEVELOPER_DATA_ID = 207;

const START_TIME = { name: 'start_time', type: DATE_TIME };
const TIMESTAMP = { name: 'timestamp', type: DATE_TIME };
const ELAPSED = { name: 'total_elapsed_time', scale: 1000 };
const TIMER = { name: 'total_timer_time', scale: 1000 };
const DISTANCE = { name: 'total_distance', scale: 100 };
const CALORIES = { name: 'total_calories' };

export const MESSAGES = Object.freeze({
  [SESSION]: {
    2: START_TIME, 5: { name: 'sport', type: SPORT }, 7: ELAPSED, 8: TIMER, 9: DISTANCE, 11: CALORIES,
    26: { name: 'num_laps' }, 253: TIMESTAMP,
  },
  [LAP]: { 2: START_TIME, 7: ELAPSED, 8: TIMER, 9: DISTANCE, 11: CALORIES, 25: { name: 'sport', type: SPORT }, 253: TIMESTAMP },
  [RECORD]: { 0: { name: 'position_lat' }, 1: { name: 'position_long' }, 3: { name: 'heart_rate' }, 253: TIMESTAMP },
  [FIELD_DESCRIPTION]: {
    0: { name: 'developer_data_index' }, 1: { name: 'field_definition_number' }, 2: { name: 'fit_base_type_id' },
    3: { name: 'field_name' },
  },
  [DEVELOPER_DATA_ID]: { 3: { name: 'developer_data_index' } },
});

// Seconds from the Unix epoch to the FIT epoch, 1989-12-31 00:00 UTC.
export const FIT_EPOCH_SECONDS = 631065600;

export const SPORT_NAMES = Object.freeze({
  0: 'generic', 1: 'running', 2: 'cycling', 3: 'transition', 4: 'fitness_equipment', 5: 'swimming',
  6: 'basketball', 7: 'soccer', 8: 'tennis', 9: 'american_football', 10: 'training', 11: 'walking',
  12: 'cross_country_skiing', 13: 'alpine_skiing', 14: 'snowboarding', 15: 'rowing', 16: 'mountaineering',
  17: 'hiking', 18: 'multisport', 19: 'paddling', 20: 'flying', 21: 'e_biking', 22: 'motorcycling', 23: 'boating',
  24: 'driving', 25: 'golf', 26: 'hang_gliding', 27: 'horseback_riding', 28: 'hunting', 29: 'fishing',
  30: 'inline_skating', 31: 'rock_climbing', 32: 'sailing', 33: 'ice_skating', 34: 'sky_diving', 35: 'snowshoeing',
  36: 'snowmobiling', 37: 'stand_up_paddleboarding', 38: 'surfing', 39: 'wakeboarding', 40: 'water_skiing',
  41: 'kayaking', 42: 'rafting', 43: 'windsurfing', 44: 'kitesurfing', 45: 'tactical', 46: 'jumpmaster',
  47: 'boxing', 48: 'floor_climbing', 49: 'baseball', 53: 'diving', 56: 'shooting', 58: 'winter_sport',
  59: 'grinding', 62: 'hiit', 63: 'video_gaming', 64: 'racket', 65: 'wheelchair_push_walk',
  66: 'wheelchair_push_run', 67: 'meditation', 68: 'para_sport', 69: 'disc_golf', 70: 'team_sport', 71: 'cricket',
  72: 'rugby', 73: 'hockey', 74: 'lacrosse', 75: 'volleyball', 76: 'water_tubing', 77: 'wakesurfing',
  78: 'water_sport', 79: 'archery', 80: 'mixed_martial_arts', 81: 'motor_sports', 82: 'snorkeling', 83: 'dance',
  84: 'jump_rope', 85: 'pool_apnea', 86: 'mobility', 87: 'geocaching', 88: 'canoeing', 254: 'all',
});
