# Learning and accessibility settings

Settings → Learning and accessibility holds every learning aid, saved per signed-in account in the current browser (`preferences:v1:user:<id>`; a guest bucket is used when signed out):

| Setting | Default | Effect |
| --- | --- | --- |
| Coach tips | on | Tips tab in the game room, first-game coach marks and the lesson highlight after two wrong tries. |
| Show legal moves | on | Dots on squares the selected piece can reach. The selected piece is outlined either way. Also switchable in the Tips tab. |
| Confirm moves on touch | off | On touch screens, a chosen move waits in a Cancel/Confirm bar. Until the user changes this setting it is on automatically for their first three games played on a touch screen. |
| Show the start guide | on | The first-steps card on the Play overview for players without completed games. |
| Text size | Default | Root font scale of 100%, 115% or 130% for the whole application. |
| Colour scheme | Dark | The existing theme setting (stored separately). |

Internal keys also record `tourSeen`, `coachMarksSeen` and `detailedReview`. Earlier device-wide `text_size` and `move_guidance` values are used as defaults, so returning players keep their choices. None of these settings affects move legality.

See [preferences.js](../../frontend/src/features/settings/preferences.js), [SettingsContext.jsx](../../frontend/src/context/SettingsContext.jsx), [the settings page](../../frontend/src/pages/SettingsPage.jsx), and the `test:e2e:settings` and `test:e2e:guided` browser checks.
