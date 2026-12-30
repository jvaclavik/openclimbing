import { useTheme } from '@emotion/react';
import { GRADE_SYSTEMS, GradeSystem } from './gradeSystems';

type GradeTable = Record<GradeSystem, Array<string>>;

// The order of the GRADE_SYSTEMS array must be the same as CSV below !!

// Source of this table is: https://wiki.openstreetmap.org/wiki/Climbing#Grading
// Source: the UIAA chart "Climbing grades compared". Rows the chart does not
// have (half steps such as 6-/6, everything above 12+) are interpolated. Not in
// the chart at all: V Grade, French British, WI, Mixed and Fontainebleau, which
// come from https://wiki.openstreetmap.org/wiki/Climbing/Grading
//
// Deviations from the chart:
// - UIAA 5 is 4c/4c+ in French; the chart prints 5a/5b, harder than its own 5+ (5a)
// - French 8c, which the chart skips, sits between 10+ (8b+) and 11- (8c+)
// - Brazilian VI+ is written as VIsup, the chart mixes both spellings
//
// A grade is converted by the FIRST row it appears in, so a plain grade must
// not show up earlier than in the row it is equivalent to.
export const gradeTableString = `UIAA,    French, Saxon,       YDS,       V Grade, UK Tech, UK ADJ,  French British, Norwegian, WI,   Mixed, Polish,  Fontainebleau, Finnish, Ewbank, Brazilian, South African, Russian
1-,      1,      I,           4,         VB-,     1,       M,       1,              1-,        WI2,  M2,    I-,      2-,            1,       1,      I,         1,             1A
1,       1,      I,           5.0,       VB-,     1,       D,       1,              1,         WI2,  M2,    I,       2-,            1,       2,      Isup,      2,             1A
1+,      1,      I,           5.0,       VB-,     1,       D,       1,              1+,        WI2,  M2,    I+,      2-,            1,       3,      Isup,      3,             1B
2-,      2,      II,          5.1,       VB-,     2,       D,       1,              2-,        WI2,  M2,    II-,     2-,            2,       4,      II,        4,             2A
2,       2,      II,          5.1,       VB-,     2,       D,       1,              2,         WI2,  M2,    II,      2,             2,       5,      II,        5,             2A
2+,      2,      II,          5.2,       VB-,     2,       D,       1,              2+,        WI2,  M2,    II+,     2,             2,       6,      II,        6,             2B
2+,      2,      II,          5.2,       VB-,     2,       D,       1,              2+,        WI2,  M2,    II+,     2,             2,       7,      II,        7,             2B
3-,      3a,     III,         5.3,       VB-,     3,       D,       1/2,            3-,        WI2,  M2,    III-,    2+,            2+,      8,      IIsup,     8,             2B
3,       3b,     III,         5.3,       VB-,     3,       D,       1/2,            3,         WI3,  M3,    III,     2+,            2+,      9,      IIsup,     9,             2B/3A
3+,      3b,     III,         5.4,       VB-,     3,       D,       1/2,            3+,        WI3,  M3,    III+,    2+,            2+,      10,     IIsup,     10,            3A
4-,      3b/3c,  III,         5.4,       VB-,     3/4a,    D/VD,    2,              3+/4-,     WI3,  M3,    IV-,     2+,            2+/3,    10/11,  IIsup/III, 10/11,         3A/3B
4,       3c,     III,         5.5,       VB-,     4a,      VD,      2,              4-,        WI3,  M3,    IV,      2+,            3,       11,     III,       11,            3B
4,       3c,     III,         5.5,       VB-,     4a,      VD,      2,              4-,        WI3,  M3,    IV,      2+,            3,       12,     III,       12,            3B
4+,      4a,     IV,          5.6,       VB-,     4a,      VD,      2,              4,         WI3,  M3,    IV+,     3-,            4,       13,     IIIsup,    13,            4A
4+,      4a+,    IV,          5.6,       VB-,     4a,      VD,      2,              4,         WI3,  M3,    IV+,     3-,            4,       13,     IIIsup,    13,            4A
5-,      4b,     V,           5.6/7,     VB-/VB,  4a/4b,   S,       2/3,            4/4+,      WI3,  M3,    V-,      3,             4+,      14,     IV,        14,            4A
5-,      4b+,    V,           5.6/7,     VB-/VB,  4a/4b,   S,       2/3,            4+,        WI3,  M3,    V-,      3,             4+,      14,     IV,        14,            4A
5,       4c,     V/VI,        5.7,       VB,      4b,      S,       3,              4+/5,      WI4,  M4,    V-/V,    3+,            5-,      15,     IV,        15,            4A
5,       4c+,    V/VI,        5.7+,      VB,      4b,      S,       3,              4+/5,      WI4,  M4,    V,       3+,            5-/5,    15,     IV,        15,            4A
5,       4c+,    V/VI,        5.8-,      VB,      4b,      S,       3,              4+/5,      WI4,  M4,    V,       3+,            5-/5,    15,     IV,        15,            4A
5+,      5a,     VI,          5.8,       VB/V0-,  4c,      HS,      4a,             5-,        WI5,  M5,    V/V+,    4,             5,       15/16,  IV,        16,            4A
5+,      5a,     VI/VIIa,     5.8+,      VB/V0-,  4c,      HS,      4a,             5-/5,      WI5,  M5,    V+,      4,             5/5+,    16,     IV,        16,            4A
5+,      5a,     VI/VIIa,     5.9-,      VB/V0-,  4c,      HS/VS,   4a,             5-/5,      WI5,  M5,    V+,      4,             5/5+,    16,     IV,        16,            4A
6-,      5a+,    VIIa,        5.9,       V0-,     4c/5a,   VS,      4a/4b,          5,         WI6,  M6,    V+/VI-,  4,             5+,      16/17,  IVsup,     17,            4B
6-,      5b,     VIIa,        5.9,       V0-,     4c/5a,   VS,      4a/4b,          5,         WI6,  M6,    V+/VI-,  4,             5+,      16/17,  IVsup,     17,            4B
6-/6,    5b/5b+, VIIa/VIIb,   5.9+,      V0-,     4c/5a,   VS/HVS,  4a/4b,          5/5+,      WI6,  M6,    V+/VI-,  4,             5+,      16/17,  IVsup/V,   17/18,         4B
6,       5b+,    VIIb,        5.9/10a,   V0-/V0,  5a,      HVS,     4b,             5+,        WI6,  M6,    VI-,     4+,            5+/6-,   17,     V,         18,            4B
6,       5c,     VIIb,        5.9/10a,   V0-/V0,  5a,      HVS,     4b,             5+,        WI6,  M6,    VI-,     4+,            5+/6-,   17,     V,         18,            4B
6/6+,    5c/5c+, VII,         5.9/10a,   V0-/V0,  5a,      HVS,     4b,             5+/6-,     WI6,  M6,    VI-/VI,  4+,            5+/6-,   17/18,  Vsup,      18/19,         4B
6+,      5c+,    VIIc,        5.10a,     V0,      5a/5b,   HVS,     4c,             6-,        WI6,  M6,    VI,      4+,            6-,      18,     VI,        19,            4B
6+,      6a,     VIIc,        5.10a,     V0,      5a/5b,   HVS,     4c,             6-,        WI6,  M6,    VI,      4+,            6-,      18,     VI,        19,            4B
6+,      6a,     VIIc,        5.10-,     V0,      5a/5b,   HVS,     4c,             6-,        WI6,  M6,    VI,      4+,            6-,      18,     VI,        19,            4B
6+/7-,   6a/6a+, VIIc/VIIIa,  5.10a/b,   V0,      5a/5b,   HVS/E1,  4c,             6-/6,      WI6,  M6,    VI/VI+,  5-,            6-,      18/19,  VI,        19/20,         4B/5A
7-,      6a+,    VIIIa,       5.10b,     V0+,     5b,      E1,      5a,             6,         WI6,  M6,    VI+,     5-,            6-/6,    19,     VI/VIsup,  20,            5A
7-,      6a+,    VIII,        5.10b/c,   V0+,     5b,      E1,      5a,             6,         WI6,  M6,    VI+,     5,             6-/6,    19,     VI/VIsup,  20,            5A
7-/7,    6a+/6b, VIIIa/VIIIb, 5.10,      V0+,     5b,      E1/E2,   5a,             6/6+,      WI6,  M6,    VI+/1,   5,             6,       19/20,  VI/VIsup,  20/21,         5A
7,       6b,     VIIIb,       5.10c,     V1,      5b/5c,   E2,      5b,             6+,        WI7,  M7,    VI.1,    5+,            6/6+,    20,     VIsup,     21,            5A
7,       6b,     VIIIb,       5.10c/d,   V1,      5b/5c,   E2,      5b,             6+,        WI7,  M7,    VI.1/1+, 5+,            6/6+,    20,     VIsup,     22,            5A
7/7+,    6b/6b+, VIIIb/VIIIc, 5.10d,     V1,      5b/5c,   E2/E3,   5b,             6+/7-,     WI7,  M7,    VI.1+,   5+,            6+,      20/21,  VIsup,     22,            5A
7/7+,    6b/6b+, VIIIb/VIIIc, 5.10+,     V1,      5b/5c,   E2/E3,   5b,             6+/7-,     WI7,  M7,    VI.1+,   5+,            6+,      20/21,  VIsup,     22,            5A
7+,      6b+,    VIIIc,       5.11a,     V1/V2,   5c,      E3,      5c,             7-,        WI7,  M7,    VI.1+/2, 5+/6A,         6+/7-,   21,     VIsup,     22/23,         5A
7+,      6b+/6c, VIIIc,       5.11a,     V1/V2,   5c,      E3,      5c,             7-,        WI7,  M7,    VI.2,    5+/6A,         6+/7-,   21/22,  VIsup,     23,            5A
7+,      6c,     VIIIc,       5.11-,     V1/V2,   5c,      E3,      5c,             7-,        WI7,  M7,    VI.2,    5+/6A,         6+/7-,   22,     VIsup,     23,            5A
7+/8-,   6c/6c+, VIIIc/IXa,   5.11a/b,   V1/V2,   5c,      E3,      5c,             7-/7,      WI7,  M7,    VI.2/2+, 5+/6A,         6+/7-,   22,     VIsup/7a,  23/24,         5A/5B
8-,      6c+,    IXa,         5.11b,     V2,      5c/6a,   E3,      6a,             7,         WI8,  M8,    VI.2+,   6A,            7-,      22/23,  7a,        24,            5B
8-,      6c+,    IXa,         5.11b/c,   V2,      5c/6a,   E3,      6a,             7,         WI8,  M8,    VI.2+,   6A,            7-,      23,     7b,        24,            5B
8-,      6c+,    IXa/IXb,     5.11c,     V2,      5c/6a,   E3,      6a,             7,         WI8,  M8,    VI.2+,   6A,            7-,      23,     7b/7c,     24,            5B
8-/8,    6c+/7a, IXa/IXb,     5.11c/d,   V2,      5c/6a,   E3/E4,   6a,             7/7+,      WI8,  M8,    VI.2+/3, 6A,            7-/7,    23,     7b/7c,     24/25,         5B
8,       7a,     IXb,         5.11d,     V3,      6a,      E4,      6b,             7+,        WI8,  M8,    VI.3,    6A+,           7,       23/24,  7c,        25,            5B
8,       7a,     IXb,         5.11+,     V3,      6a,      E4,      6b,             7+,        WI8,  M8,    VI.3,    6A+,           7,       24,     7c,        25,            5B
8/8+,    7a/7a+, IXb/IXc,     5.11d/12a, V3,      6a,      E4/E5,   6b,             7+/8-,     WI8,  M8,    VI.3/3+, 6A+,           7/7+,    24,     7c/8a,     25/26,         5B
8+,      7a+,    IXc,         5.12a,     V3/V4,   6a,      E5,      6b+,            8-,        WI8,  M8,    VI.3+,   6A+/6B,        7+,      24/25,  8a,        26,            5B
8+,      7a+/7b, IXc,         5.12-,     V3/V4,   6a,      E5,      6b+,            8-,        WI8,  M8,    VI.3+/4, 6A+/6B,        7+,      25,     8a/8b,     26/27,         5B
8+,      7b,     IXc/Xa,      5.12a/b,   V3/V4,   6a,      E5,      6b+,            8-,        WI8,  M8,    VI.4,    6A+/6B,        7+,      25,     8b,        27,            5B
8+,      7b,     IXc/Xa,      5.12b,     V3/V4,   6a,      E5,      6b+,            8-,        WI8,  M8,    VI.4,    6A+/6B,        7+,      25,     8b,        27,            5B
8+/9-,   7b,     IXc/Xa,      5.12b/c,   V3/V4,   6a/6b,   E5/E6,   6b+,            8-/8,      WI8,  M8,    VI.4,    6A+/6B,        7+/8-,   25/26,  8b/8c,     27,            5B/6A
8+/9-,   7b,     IXc/Xa,      5.12,      V3/V4,   6a/6b,   E5/E6,   6b+,            8-/8,      WI8,  M8,    VI.4,    6A+/6B,        7+/8-,   25/26,  8b/8c,     27,            5B/6A
9-,      7b/7b+, Xa,          5.12c,     V4,      6b,      E6,      6c,             8,         WI8,  M8,    VI.4/4+, 6B,            8-,      26,     8c,        27/28,         6A
9-,      7b+,    Xa,          5.12c,     V4,      6b,      E6,      6c,             8,         WI8,  M8,    VI.4+,   6B,            8-/8,    26,     8c,        28,            6A
9-/9,    7b+/7c, Xa/Xb,       5.12c/d,   V4,      6b,      E6,      6c,             8/8+,      WI8,  M8,    VI.4+,   6B,            8,       26/27,  8c/9a,     28/29,         6A
9,       7c,     Xb,          5.12d,     V4/V5,   6b/6c,   E6,      6c+,            8+,        WI9,  M9,    VI.4+/5, 6B+,           8/8+,    27,     9a,        29,            6A
9/9+,    7c/7c+, Xb/Xc,       5.12+,     V4/V5,   6b/6c,   E6/E7,   6c+,            8+,        WI9,  M9,    VI.4+/5, 6B/6C,         8+,      27/28,  9a/9b,     29/30,         6A
9+,      7c+,    Xc,          5.13a,     V5,      6c,      E7,      7a,             8+/9-,     WI9,  M9,    VI.5,    6C,            9-,      28,     9b,        30,            6A
9+,      7c+,    Xc,          5.13-,     V5,      6c,      E7,      7a,             8+/9-,     WI9,  M9,    VI.5,    6C,            9-/9,    28,     9c,        31,            6A
9+/10-,  7c+/8a, Xc/XIa,      5.13a/b,   V5,      6c/7a,   E7/E8,   7a,             8+/9-,     WI9,  M9,    VI.5/5+, 6C+,           9,       28/29,  9c/10a,    31,            6A/6B
10-,     8a,     XIa,         5.13b,     V6,      7a,      E8,      7a+,            9-,        WI9,  M9,    VI.5+,   7A,            9/9+,    29,     10a,       31/32,         6B
10-,     8a,     XIa,         5.13b/c,   V6,      7a,      E8,      7a+,            9-,        WI9,  M9,    VI.5+,   7A,            9+,      29/30,  10a,       32,            6B
10-,     8a,     XIa,         5.13c,     V6,      7a,      E8,      7a+,            9-,        WI9,  M9,    VI.5+,   7A,            9+,      30,     10a,       32,            6B
10-/10,  8a/8a+, XIa/XIb,     5.13,      V6,      7a,      E8/E9,   7a+,            9-/9,      WI9,  M9,    VI.5+/6, 7A,            9+/10-,  30,     10a/10b,   32,            6B
10,      8a+,    XIb,         5.13c/d,   V6/V7,   7a,      E9,      7a+/7b,         9,         WI9,  M9,    VI.6,    7A/7A+,        10-,     30/31,  10b,       32/33,         6B
10,      8a+/8b, XIb,         5.13+,     V6/V7,   7a,      E9,      7a+/7b,         9,         WI9,  M9,    VI.6,    7A/7A+,        10-/10,  31,     10b,       33,            6B
10,      8b,     XIb,         5.13d,     V6/V7,   7a,      E9,      7a+/7b,         9,         WI9,  M9,    VI.6,    7A/7A+,        10-/10,  31,     10b,       33,            6B
10/10+,  8b/8b+, XIb/XIc,     5.13d/14a, V6/V7,   7a/7b,   E9/E10,  7a+/7b,         9/9+,      WI9,  M9,    VI.6/6+, 7A/7A+,        10,      31/32,  10b/10c,   33/34,         6B
10+,     8b+,    XIc,         5.14a,     V7,      7b,      E10,     7b,             9+,        WI10, M10,   VI.6+,   7A+,           10/10+,  32,     10c,       34,            6B
10+,     8b+,    XIc,         5.14-,     V7,      7b,      E10,     7b,             9+,        WI10, M10,   VI.6+,   7A+,           10+,     32,     11a,       34,            6B
10+/11-, 8b+/8c, XIc/XIIa,    5.14a/b,   V7,      7b,      E10/E11, 7b,             9+/10-,    WI10, M10,   VI.6+/7, 7A+,           10+/11-, 32/33,  11a/11b,   34/35,         6B/7A
10+/11-, 8c,     XIc/XIIa,    5.14a/b,   V7,      7b,      E10/E11, 7b,             9+/10-,    WI10, M10,   VI.6+/7, 7A+,           10+/11-, 32/33,  11a/11b,   34/35,         6B/7A
10+/11-, 8c/8c+, XIc/XIIa,    5.14a/b,   V7,      7b,      E10/E11, 7b,             9+/10-,    WI10, M10,   VI.6+/7, 7A+,           10+/11-, 32/33,  11a/11b,   34/35,         6B/7A
11-,     8c+,    XIIa,        5.14b,     V8,      7b,      E11,     7b+,            10-,       WI10, M10,   VI.7,    7B,            11-,     33,     11b,       35,            7A
11-,     8c+,    XIIa,        5.14,      V8,      7b,      E11,     7b+,            10-,       WI10, M10,   VI.7,    7B,            11-,     33,     11b,       35,            7A
11-/11,  8c+/9a, XIIa/XIIb,   5.14b/c,   V8,      7b,      E11/E12, 7b+,            10-,       WI10, M10,   VI.7/7+, 7B+,           11-/11,  33/34,  11b/11c,   35/36,         7A
11,      9a,     XIIb,        5.14c,     V9,      7b,      E12,     7c,             10-/10,    WI10, M10,   VI.7+,   7C,            11,      34,     11c,       36,            7A
11/11+,  9a,     XIIb/XIIc,   5.14c/d,   V9,      7b/7c,   E12,     7c,             10,        WI10, M10,   VI.7+/8, 7C,            11/11+,  34/35,  11c,       36/37,         7A
11/11+,  9a,     XIIb/XIIc,   5.14+,     V9,      7b/7c,   E12,     7c,             10,        WI10, M10,   VI.7+/8, 7C,            11/11+,  34/35,  11c,       36/37,         7A
11+,     9a/9a+, XIIc,        5.14d,     V10,     7c,      E12,     7c+,            10/10+,    WI10, M10,   VI.8,    7C+,           11+,     35,     11c/12a,   37,            7A
11+,     9a+,    XIIc,        5.15a,     V10,     7c,      E12,     7c+,            10/10+,    WI10, M10,   VI.8,    7C+,           11+,     36,     12a,       38,            7A
11+/12-, 9a+/9b, XIIc/XIIIa,  5.15a/b,   V10,     7c,      E12,     7c+,            10/10+,    WI10, M10,   VI.8/8+, 7C+,           11+/12-, 36/37,  12a/12b,   38,            7A/7B
12-,     9b,     XIIIa,       5.15b,     V10/V11, 7c,      E12,     7c+/8a,         10+,       WI11, M11,   VI.8+,   7C+/8A,        12-,     37,     12b,       38/39,         7B
12-/12,  9b/9b+, XIIIa/XIIIb, 5.15b/c,   V10/V11, 7c,      E12,     7c+/8a,         10+/11-,   WI11, M11,   VI.8+/9, 7C+/8A,        12-/12,  37/38,  12b/12c,   39,            7B
12,      9b+,    XIIIb,       5.15c,     V11,     7c,      E12,     8a,             11-,       WI11, M11,   VI.9,    8A,            12,      38,     12c,       40,            7B
12/12+,  9b+/9c, XIIIb/XIIIc, 5.15c/d,   V11,     7c,      E12,     8a,             11-/11,    WI11, M11,   VI.9/9+, 8A,            12/12+,  38/39,  >12c,      >40,           7B
12+,     9c,     XIIIc,       5.15d,     V12,     7c,      E12,     8a+/8b,         11,        WI11, M11,   VI.9+,   8A+,           12+,     39,     >12c,      >40,           7B
12+/13-, 9c/9c+, >XIIIc,      >5.15d,    V12,     >7c,     >E12,    8a+/8b,         11/11+,    WI11, M11,   >VI.9+,  8A+,           >12+,    >39,    >12c,      >40,           >7B
13-,     9c+,    >XIIIc,      >5.15d,    V13,     >7c,     >E12,    8b,             11+,       WI11, M11,   >VI.9+,  8B,            >12+,    >39,    >12c,      >40,           >7B
13-/13,  9c+,    >XIIIc,      >5.15d,    V13,     >7c,     >E12,    8b,             11+,       WI11, M11,   >VI.9+,  8B,            >12+,    >39,    >12c,      >40,           >7B
13,      10a,    >XIIIc,      >5.15d,    V14,     >7c,     >E12,    8b+,            11+,       WI12, M12,   >VI.9+,  8B+,           >12+,    >39,    >12c,      >40,           >7B
13/13+,  >10a,   >XIIIc,      >5.15d,    V14,     >7c,     >E12,    8b+,            11+/12-,   WI12, M12,   >VI.9+,  8B+,           >12+,    >39,    >12c,      >40,           >7B
13+,     >10a,   >XIIIc,      >5.15d,    V15,     >7c,     >E12,    8c,             12-,       WI13, M13,   >VI.9+,  8C,            >12+,    >39,    >12c,      >40,           >7B
13+,     >10a,   >XIIIc,      >5.15d,    V15,     >7c,     >E12,    8c,             12-/12,    WI13, M13,   >VI.9+,  8C+,           >12+,    >39,    >12c,      >40,           >7B
13+/14-, >10a,   >XIIIc,      >5.15d,    V15,     >7c,     >E12,    8c,             12,        WI13, M13,   >VI.9+,  9A,            >12+,    >39,    >12c,      >40,           >7B
13+/14-, >10a,   >XIIIc,      >5.15d,    V15,     >7c,     >E12,    8c,             12/12+,    WI13, M13,   >VI.9+,  9A+,           >12+,    >39,    >12c,      >40,           >7B
14-,     >10a,   >XIIIc,      >5.15d,    V15,     >7c,     >E12,    8c+,            12+,       WI13, M13,   >VI.9+,  9B,            >12+,    >39,    >12c,      >40,           >7B`;
// The hue must walk monotonically towards red as the grade rises
// (teal → lime → amber → orange → red); a tier that jumps back makes it
// impossible to tell which of two neighbours is the easier one. The easiest
// tier keeps a blue component so it survives red-green colour blindness, where
// the ramp otherwise collapses into one olive tone.
// Every tier lightens for dark mode – on a near-black panel a colour darker
// than its light-mode counterpart disappears. The dark ramp also steps down in
// luminance from 6- upwards, so neighbouring tiers stay apart even where their
// hues are close (orange vs. red) or for colour-blind readers.
export const gradeColors = {
  '1-': { light: '#026979', dark: '#10adb2' },
  '1': { light: '#026979', dark: '#10adb2' },
  '1+': { light: '#026979', dark: '#10adb2' },
  '2-': { light: '#026979', dark: '#10adb2' },
  '2': { light: '#026979', dark: '#10adb2' },
  '2+': { light: '#026979', dark: '#10adb2' },
  '3-': { light: '#026979', dark: '#10adb2' },
  '3': { light: '#026979', dark: '#10adb2' },
  '3+': { light: '#026979', dark: '#10adb2' },
  '4-': { light: '#5c9900', dark: '#7dd100' },
  '4': { light: '#5c9900', dark: '#7dd100' },
  '4+': { light: '#5c9900', dark: '#7dd100' },
  '5-': { light: '#5c9900', dark: '#7dd100' },
  '5': { light: '#5c9900', dark: '#7dd100' },
  '5+': { light: '#5c9900', dark: '#7dd100' },
  '6-': { light: '#D49D05', dark: '#efca00' },
  '6-/6': { light: '#D49D05', dark: '#efca00' },
  '6': { light: '#D49D05', dark: '#efca00' },
  '6/6+': { light: '#D49D05', dark: '#efca00' },
  '6+': { light: '#D49D05', dark: '#efca00' },
  '6+/7-': { light: '#D49D05', dark: '#efca00' },
  '7-': { light: '#D49D05', dark: '#efca00' },
  '7-/7': { light: '#D49D05', dark: '#efca00' },
  '7': { light: '#D49D05', dark: '#efca00' },
  '7/7+': { light: '#D49D05', dark: '#efca00' },
  '7+': { light: '#D49D05', dark: '#efca00' },
  '7+/8-': { light: '#D49D05', dark: '#efca00' },
  '8-': { light: '#CC6300', dark: '#ff8f1f' },
  '8-/8': { light: '#CC6300', dark: '#ff8f1f' },
  '8': { light: '#CC6300', dark: '#ff8f1f' },
  '8/8+': { light: '#CC6300', dark: '#ff8f1f' },
  '8+': { light: '#CC6300', dark: '#ff8f1f' },
  '8+/9-': { light: '#CC6300', dark: '#ff8f1f' },
  '9-': { light: '#CC6300', dark: '#ff8f1f' },
  '9-/9': { light: '#CC6300', dark: '#ff8f1f' },
  '9': { light: '#CC6300', dark: '#ff8f1f' },
  '9/9+': { light: '#CC6300', dark: '#ff8f1f' },
  '9+': { light: '#CC6300', dark: '#ff8f1f' },
  '9+/10-': { light: '#CC6300', dark: '#ff8f1f' },
  '10-': { light: '#9C0101', dark: '#c9203c' },
  '10-/10': { light: '#9C0101', dark: '#c9203c' },
  '10': { light: '#9C0101', dark: '#c9203c' },
  '10/10+': { light: '#9C0101', dark: '#c9203c' },
  '10+': { light: '#9C0101', dark: '#c9203c' },
  '10+/11-': { light: '#9C0101', dark: '#c9203c' },
  '11-': { light: '#9C0101', dark: '#c9203c' },
  '11-/11': { light: '#9C0101', dark: '#c9203c' },
  '11': { light: '#9C0101', dark: '#c9203c' },
  '11/11+': { light: '#9C0101', dark: '#c9203c' },
  '11+': { light: '#9C0101', dark: '#c9203c' },
  '11+/12-': { light: '#9C0101', dark: '#c9203c' },
  '12-': { light: '#9C0101', dark: '#c9203c' },
  '12-/12': { light: '#9C0101', dark: '#c9203c' },
  '12': { light: '#9C0101', dark: '#c9203c' },
  '12/12+': { light: '#9C0101', dark: '#c9203c' },
  '12+': { light: '#9C0101', dark: '#c9203c' },
  '12+/13-': { light: '#9C0101', dark: '#c9203c' },
  '13-': { light: '#9C0101', dark: '#c9203c' },
  '13-/13': { light: '#9C0101', dark: '#c9203c' },
  '13': { light: '#9C0101', dark: '#c9203c' },
  '13/13+': { light: '#9C0101', dark: '#c9203c' },
  '13+': { light: '#9C0101', dark: '#c9203c' },
  '13+/14-': { light: '#9C0101', dark: '#c9203c' },
  '14-': { light: '#9C0101', dark: '#c9203c' },
  '14': { light: '#9C0101', dark: '#c9203c' },
};

export const useGetSliderColors = (grades: string[]) => {
  const uniqueGrades = [...new Set(grades)];
  const g4 = uniqueGrades.indexOf(grades[GRADE_TABLE.uiaa.indexOf('4-')]);
  const g6 = uniqueGrades.indexOf(grades[GRADE_TABLE.uiaa.indexOf('6-')]);
  const g8 = uniqueGrades.indexOf(grades[GRADE_TABLE.uiaa.indexOf('8-')]);
  const g10 = uniqueGrades.indexOf(grades[GRADE_TABLE.uiaa.indexOf('10-')]);

  const max = uniqueGrades.length;
  const p4 = Math.round((g4 / max) * 100);
  const p6 = Math.round((g6 / max) * 100);
  const p8 = Math.round((g8 / max) * 100);
  const p10 = Math.round((g10 / max) * 100);

  const skin = useTheme().palette.mode;
  const color = gradeColors['1-'][skin];
  const color4 = gradeColors['4-'][skin];
  const color6 = gradeColors['6-'][skin];
  const color8 = gradeColors['8-'][skin];
  const color10 = gradeColors['10-'][skin];

  return `linear-gradient(90deg,
            ${color} ${p4}%, ${color4} ${p4}%,
            ${color4} ${p6}%, ${color6} ${p6}%,
            ${color6} ${p8}%, ${color8} ${p8}%,
            ${color8} ${p10}%, ${color10} ${p10}%`;
};

export const csvToArray = (csv: string) => {
  const rows = csv.split('\n');
  const data = rows.slice(1);
  return data.map((dataRow) => {
    const rowDifficulties = dataRow.split(',');
    return rowDifficulties.map((difficulty) => difficulty.trimStart().trim());
  });
};

export const transposeArrays = (t: Array<Array<any>>) =>
  t[0].map((_, colIndex) => t.map((row) => row[colIndex]));

export const getCsvGradeData = (): GradeTable => {
  const transposedTable = transposeArrays(csvToArray(gradeTableString));

  return transposedTable.reduce(
    (acc, row, index) =>
      GRADE_SYSTEMS[index]
        ? {
            ...acc,
            [GRADE_SYSTEMS[index].key]: row,
          }
        : acc,
    {},
  );
};

export const GRADE_TABLE: GradeTable = getCsvGradeData();
