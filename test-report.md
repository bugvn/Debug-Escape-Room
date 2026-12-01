# REMEDIATE test report

Run: 2026-12-01 11:36:46 UTC<br>
Command: `node tools/run-tests.js`

## Summary

| Level | What it checks | Tests | Passed | Failed | Skipped |
| --- | --- | ---: | ---: | ---: | ---: |
| Unit | one function or module at a time (scoring, adaptive rules, anti-cheat, analytics, lesson gate rules, login form rules) | 106 | 106 | 0 | 0 |
| Integration | modules working together (account + level + lecture gate, puzzle bank + rules + scoring) | 21 | 21 | 0 | 0 |
| System | the whole site end to end without a browser (pages, files, links, full player journey, real Python puzzle check) | 36 | 36 | 0 | 0 |
| **Total** | | **163** | **163** | **0** | **0** |

## Unit tests

| ID | Test | File | Result |
| --- | --- | --- | --- |
| UNI-001 | bank: unique ids, every category x level covered, valid fields | adaptive.test.js | PASS |
| UNI-002 | tag -> category | adaptive.test.js | PASS |
| UNI-003 | applyVariant forces text input for Type puzzles, pyLiteral makes valid python | adaptive.test.js | PASS |
| UNI-004 | accuracy counts submits only | adaptive.test.js | PASS |
| UNI-005 | clean fast win moves up one level | adaptive.test.js | PASS |
| UNI-006 | top level stays at top, bottom level stays at bottom | adaptive.test.js | PASS |
| UNI-007 | slow, hint-heavy or sloppy win stays | adaptive.test.js | PASS |
| UNI-008 | very low accuracy or leaving early moves down | adaptive.test.js | PASS |
| UNI-009 | left after solving most puzzles with good accuracy stays | adaptive.test.js | PASS |
| UNI-010 | weak categories need 2 misses, worst first, runs ignored | adaptive.test.js | PASS |
| UNI-011 | room: 4 distinct puzzles, all from the asked level when the bank has enough | adaptive.test.js | PASS |
| UNI-012 | room: weak categories are always included, capped by weakSlots | adaptive.test.js | PASS |
| UNI-013 | room: tops up from the nearest level when a level is short | adaptive.test.js | PASS |
| UNI-014 | room: puzzles from the last room are not repeated | adaptive.test.js | PASS |
| UNI-015 | room: every object gets a puzzle, themed on the object that was clicked | adaptive.test.js | PASS |
| UNI-016 | theming: {obj} and {objfile} are filled in, plainTitle drops the token | adaptive.test.js | PASS |
| UNI-017 | room: a weak category gets a puzzle one level easier | adaptive.test.js | PASS |
| UNI-018 | weak categories expire once the player gets them right | adaptive.test.js | PASS |
| UNI-019 | perfect instant escape is 100 | score.test.js | PASS |
| UNI-020 | no time bonus at or over par | score.test.js | PASS |
| UNI-021 | half of par gives half the bonus | score.test.js | PASS |
| UNI-022 | left room gets no time bonus | score.test.js | PASS |
| UNI-023 | hints cost 3 each | score.test.js | PASS |
| UNI-024 | wrong submits cost 2 each, capped at 20 | score.test.js | PASS |
| UNI-025 | test runs never cost points | score.test.js | PASS |
| UNI-026 | rows saved before the kind column count as submits | score.test.js | PASS |
| UNI-027 | score never goes below 0 | score.test.js | PASS |
| UNI-028 | ranks | score.test.js | PASS |
| UNI-029 | copy, paste, cut, drop and big inserts are strikes | integrity.test.js | PASS |
| UNI-030 | right-click and devtools keys are logged but free | integrity.test.js | PASS |
| UNI-031 | leaving the window only costs a strike after the grace time | integrity.test.js | PASS |
| UNI-032 | developer-tools shortcuts are recognised, normal typing is not | integrity.test.js | PASS |
| UNI-033 | typing one character is fine, a long one-shot insert is not | integrity.test.js | PASS |
| UNI-034 | descriptive helpers match hand-checked values and ignore nulls | analytics.test.js | PASS |
| UNI-035 | rows from Supabase / CSV are cleaned, in-progress games dropped, no group column needed | analytics.test.js | PASS |
| UNI-036 | csv parser handles quotes, commas and blank lines | analytics.test.js | PASS |
| UNI-037 | analyze: one group, kpis, per-room means and SDs are hand-checkable | analytics.test.js | PASS |
| UNI-038 | first-attempt success and attempts per puzzle come from the submits | analytics.test.js | PASS |
| UNI-039 | first room vs last room: improved / same / dropped use a 5 point band | analytics.test.js | PASS |
| UNI-040 | weakest topic per player needs 2+ submits in a topic | analytics.test.js | PASS |
| UNI-041 | rule check re-runs js/adaptive.js on the logged submits and finds a wrong next level | analytics.test.js | PASS |
| UNI-042 | room level and starting level filters narrow every number | analytics.test.js | PASS |
| UNI-043 | sample data: 30 players, 3 rooms each, repeatable, rules agree with the log | analytics.test.js | PASS |
| UNI-044 | insights are descriptive: no significance claims, no control group, empty data does not crash | analytics.test.js | PASS |
| UNI-045 | report CSV has mean, SD and n columns and no control column | analytics.test.js | PASS |
| UNI-046 | integrity rows are cleaned; a free event is not a strike | analytics.test.js | PASS |
| UNI-047 | excluding flagged games removes them from every number | analytics.test.js | PASS |
| UNI-048 | analysis without any integrity data still works and says so | analytics.test.js | PASS |
| UNI-049 | new account (never saw a lesson) must see the lesson at any level | progress.test.js | PASS |
| UNI-050 | same level again: no lesson, straight to the game | progress.test.js | PASS |
| UNI-051 | moving up a level brings the lesson back | progress.test.js | PASS |
| UNI-052 | moving down a level does not repeat a lesson they already finished | progress.test.js | PASS |
| UNI-053 | unknown level counts as BEGINNER; higherLevel ignores missing values | progress.test.js | PASS |
| UNI-054 | wiring: game room reads the saved level and enforces the gate; Play buttons use it | progress.test.js | PASS |
| UNI-055 | sql: migration-06 adds both columns, the sync trigger and the sign-up level | progress.test.js | PASS |
| UNI-056 | lessons: one module per level, every lesson complete | progress.test.js | PASS |
| UNI-057 | UT-L1 empty email: "Email is required" with different wording for log in and create | login.test.js | PASS |
| UNI-058 | UT-L2 email length: 50 passes, 51 is too long | login.test.js | PASS |
| UNI-059 | UT-L3 email format: bad shapes rejected, padded valid email passes | login.test.js | PASS |
| UNI-060 | UT-L4 create password length: 7 rejected, 8 and 32 pass, 33 rejected | login.test.js | PASS |
| UNI-061 | UT-L5 create or reset password needs a letter and a number | login.test.js | PASS |
| UNI-062 | UT-L6 log in: any non-empty password passes, empty is required | login.test.js | PASS |
| UNI-063 | UT-L7 player name length: 2 rejected, 3 and 20 pass, 21 rejected | login.test.js | PASS |
| UNI-064 | UT-L8 player name characters: letters, numbers, underscore only | login.test.js | PASS |
| UNI-065 | UT-L9 wiring: login.html loads validate.js before login.js; login.js calls all three rules | login.test.js | PASS |
| UNI-066 | UT-S5 full matrix: 3 levels x 4 seen values, due only when level rank > seen rank | lesson-extra.test.js | PASS |
| UNI-067 | UT-S6 unknown, empty or lower-case level counts as BEGINNER, no crash | lesson-extra.test.js | PASS |
| UNI-068 | LEVEL_ORDER is Beginner, Intermediate, Advanced and levelRank follows it | lesson-extra.test.js | PASS |
| UNI-069 | UT-S7 higherLevel gives the higher level in either argument order, ignores null | lesson-extra.test.js | PASS |
| UNI-070 | UT-A1 helpers are null-safe: empty or all-null input gives null, not NaN | analytics-extra.test.js | PASS |
| UNI-071 | UT-A5 empty data: zero KPIs, an insights list and a CSV string, no crash | analytics-extra.test.js | PASS |
| UNI-072 | UT-A6 only unfinished games: 0 rooms counted | analytics-extra.test.js | PASS |
| UNI-073 | UT-A3 parseCSV reads Windows CRLF line endings | analytics-extra.test.js | PASS |
| UNI-074 | UT-A3 parseCSV: header only gives no rows, empty text gives no rows | analytics-extra.test.js | PASS |
| UNI-075 | UT-A4 level filter narrows every number | analytics-extra.test.js | PASS |
| UNI-076 | UT-A8 same seed gives same data; analysis and report run end to end | analytics-extra.test.js | PASS |
| UNI-077 | UT-M1 settings defaults include audio, display, gameplay, and OS motion preference | mainmenu.test.js | PASS |
| UNI-078 | UT-M2 settings merge saved values and nested keys, and invalid JSON falls back safely | mainmenu.test.js | PASS |
| UNI-079 | UT-M3 settings apply calls onChange listeners and dispatches the settings event | mainmenu.test.js | PASS |
| UNI-080 | UT-M4 shared settings load/apply, save drafts, and discard unsaved drafts | mainmenu.test.js | PASS |
| UNI-081 | UT-M5 remember-me chooses a store and clears sb-* keys from the inactive store | mainmenu.test.js | PASS |
| UNI-082 | UT-M6 pageUrl resolves the game room beside the current page URL | mainmenu.test.js | PASS |
| UNI-083 | UT-M7 local lesson completion is scoped to the matching player ID | mainmenu.test.js | PASS |
| UNI-084 | UT-M8 play routing handles new, promoted, completed, missing, and failed account data | mainmenu.test.js | PASS |
| UNI-085 | UT-M9 ambient mute state persists as true/false strings and audio can start | mainmenu.test.js | PASS |
| UNI-086 | UT-M10 header markup and hydration reflect signed-out, signed-in, admin, and analytics states | mainmenu.test.js | PASS |
| UNI-087 | UT-B1 history is newest first, numbered chronologically, and scored/ranked per game | dashboard.test.js | PASS |
| UNI-088 | UT-B2 score trend is chronological and accuracy ignores Run Test rows | dashboard.test.js | PASS |
| UNI-089 | UT-B3 mistake breakdown maps wrong submits to categories and sorts worst first | dashboard.test.js | PASS |
| UNI-090 | UT-B4 empty dashboard data has clean zero values without NaN | dashboard.test.js | PASS |
| UNI-091 | dashboard page loads the dashboard helper after its score and puzzle dependencies | dashboard.test.js | PASS |
| UNI-092 | UT-E1 empty submission is rejected with the existing required-field message | submission.test.js | PASS |
| UNI-093 | UT-E2 submission accepts 500 characters and rejects 501 | submission.test.js | PASS |
| UNI-094 | UT-E3 required function definition is enforced only when requested | submission.test.js | PASS |
| UNI-095 | wiring: game-room loads validate.js before calling the extracted submission validator | submission.test.js | PASS |
| UNI-096 | timeout constant is 5000 ms | pyrunner.test.js | PASS |
| UNI-097 | UT-E4: worker returns print output -> run() resolves with { out } and no err | pyrunner.test.js | PASS |
| UNI-098 | UT-E5: worker returns a Python error -> run() resolves with { err } and the message | pyrunner.test.js | PASS |
| UNI-099 | UT-E6: worker never replies -> TimeoutError after 5000 ms, old worker terminated, new one started | pyrunner.test.js | PASS |
| UNI-100 | UT-E7: worker cannot be created -> failed is true and run() resolves with { sys } | pyrunner.test.js | PASS |
| UNI-101 | UT-E7: worker reports a fatal load error -> failed is true and run() resolves with { sys } | pyrunner.test.js | PASS |
| UNI-102 | UT-E7: a run waiting for Python gets { sys } as soon as loading fails | pyrunner.test.js | PASS |
| UNI-103 | UT-E8: onChange is never called synchronously while the runner is being created | pyrunner.test.js | PASS |
| UNI-104 | UT-E8: restart() terminates the old worker, ready stays false until the new worker is ready, onChange fires | pyrunner.test.js | PASS |
| UNI-105 | UT-E8: onChange also fires when loading fails, and restart() clears the failure | pyrunner.test.js | PASS |
| UNI-106 | UT-E8: the runner works without any hooks | pyrunner.test.js | PASS |

## Integration tests

| ID | Test | File | Result |
| --- | --- | --- | --- |
| INT-001 | INT-01 brand-new account must see the lecture before the first game | integration/account-flow.test.js | PASS |
| INT-002 | INT-02 after finishing the lecture, the same level goes straight to the game | integration/account-flow.test.js | PASS |
| INT-003 | INT-03 old account (already played, lesson marked seen by migration) is not forced to take the lecture | integration/account-flow.test.js | PASS |
| INT-004 | INT-04 moving UP a level brings the lecture back, and the player is now at the new level | integration/account-flow.test.js | PASS |
| INT-005 | INT-05 moving DOWN a level does not repeat a lecture they already finished | integration/account-flow.test.js | PASS |
| INT-006 | INT-06 SAVED LEVEL: next visit keeps Intermediate, not the beginner level picked at sign-up | integration/account-flow.test.js | PASS |
| INT-007 | INT-07 older data without current_level falls back to the latest finished game, then to the sign-up level | integration/account-flow.test.js | PASS |
| INT-008 | INT-08 fixed-level group (adaptive = false) always stays on its start level | integration/account-flow.test.js | PASS |
| INT-009 | INT-09 if migration-06 has not been run, the game is never blocked | integration/account-flow.test.js | PASS |
| INT-010 | INT-10 offline / database error never traps the player: go to the game | integration/account-flow.test.js | PASS |
| INT-011 | INT-11 if saving "lesson finished" fails, the tab remembers it so there is no lesson loop | integration/account-flow.test.js | PASS |
| INT-012 | INT-12 the tab backup belongs to one user: another account on the same browser still sees the lecture | integration/account-flow.test.js | PASS |
| INT-013 | INT-13 every level builds a full room: 4 puzzles, one per bug type, all at that level | integration/level-flow.test.js | PASS |
| INT-014 | INT-14 a room never repeats the puzzles from the previous game when there is another choice | integration/level-flow.test.js | PASS |
| INT-015 | INT-15 a perfect, fast win scores S rank, promotes the player, and triggers the next lecture | integration/level-flow.test.js | PASS |
| INT-016 | INT-16 a slow or sloppy win stays on the same level and needs no new lecture | integration/level-flow.test.js | PASS |
| INT-017 | INT-17 leaving early with little solved moves DOWN, and the lower lecture is not repeated | integration/level-flow.test.js | PASS |
| INT-018 | INT-18 a weak bug type gets an easier puzzle next room; the other three stay at the player level | integration/level-flow.test.js | PASS |
| INT-019 | INT-19 once the weak type is answered correctly again, it stops being weak | integration/level-flow.test.js | PASS |
| INT-020 | INT-20 the level can climb Beginner -> Intermediate -> Advanced over consecutive games, and caps at Advanced | integration/level-flow.test.js | PASS |
| INT-021 | INT-21 the bank has enough puzzles at every level for a room that avoids repeats (2+ per bug type) | integration/level-flow.test.js | PASS |

## System tests

| ID | Test | File | Result |
| --- | --- | --- | --- |
| SYS-001 | folders exist | project.test.js | PASS |
| SYS-002 | all 7 pages are at the root | project.test.js | PASS |
| SYS-003 | sql files exist: schema + migration 01 to 05 | project.test.js | PASS |
| SYS-004 | no loose code left at the root (js, css, sql, tests belong in folders) | project.test.js | PASS |
| SYS-005 | every js/ file compiles | project.test.js | PASS |
| SYS-006 | every inline <script> in every page compiles | project.test.js | PASS |
| SYS-007 | every local src= and href= in every page points to a real file | project.test.js | PASS |
| SYS-008 | require() paths inside js/ and tests/ resolve | project.test.js | PASS |
| SYS-009 | package.json "check" script lists real files | project.test.js | PASS |
| SYS-010 | every id a page script asks for exists in that page (or in the shared header) | project.test.js | PASS |
| SYS-011 | no secret keys in the code (only the public Supabase key may be in the repo) | project.test.js | PASS |
| SYS-012 | puzzle ids are unique | project.test.js | PASS |
| SYS-013 | every puzzle has all its fields | project.test.js | PASS |
| SYS-014 | every category has 2+ puzzles at every level (so rooms can rotate) | project.test.js | PASS |
| SYS-015 | bug lines point at real lines of the code | project.test.js | PASS |
| SYS-016 | every puzzle variant regex matches its own code | project.test.js | PASS |
| SYS-017 | each room object owns a known category | project.test.js | PASS |
| SYS-018 | REAL PYTHON: buggy code fails and the fixed code prints the expected output (24 puzzles) | project.test.js | PASS |
| SYS-019 | every level has a room with 4 objects, a door, and all the art files | project.test.js | PASS |
| SYS-020 | the 4 objects of a room are different things | project.test.js | PASS |
| SYS-021 | every puzzle uses the {obj} / {objfile} tokens | project.test.js | PASS |
| SYS-022 | every puzzle reads right in every room object (no loose tokens, no other room's object) | project.test.js | PASS |
| SYS-023 | js/puzzles.json is valid and is what the game loads | project.test.js | PASS |
| SYS-024 | tools/fixes.json has one fix per puzzle and never ships to the browser | project.test.js | PASS |
| SYS-025 | level promotion par times fit inside the score time window | project.test.js | PASS |
| SYS-026 | the integrity rules text on the analytics page matches integrity.js | project.test.js | PASS |
| SYS-027 | analytics runs end to end on the sample data without errors | project.test.js | PASS |
| SYS-028 | analytics rule check agrees with the real rules on sample data | project.test.js | PASS |
| SYS-029 | every sql file the pages tell the user to run exists | project.test.js | PASS |
| SYS-030 | SYS-01 every page loads (HTTP 200) and has a title | system/site.test.js | PASS |
| SYS-031 | SYS-02 every script, stylesheet and file a page asks for exists | system/site.test.js | PASS |
| SYS-032 | SYS-03 every page-to-page link and button goes to a page that exists | system/site.test.js | PASS |
| SYS-033 | SYS-04 the picture files for all 3 rooms (background + every clickable object + door) exist | system/site.test.js | PASS |
| SYS-034 | SYS-05 the puzzle file the game downloads is valid and matches the bank in memory | system/site.test.js | PASS |
| SYS-035 | SYS-06 every page the player must be logged in for uses the login check | system/site.test.js | PASS |
| SYS-036 | SYS-07 full player journey: sign up, lecture, play, level up, lecture again, play, stay saved | system/site.test.js | PASS |

Browser-only checks (Google sign-in, real Supabase, clicking through the game) are in tests/MANUAL-TEST-CASES.md.
