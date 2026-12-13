# Scoring guide: entering scores on the EKAGRA website

The organising team enters everything on the **scoring site**: **https://ekagra-utsav26.vercel.app/admin**.
It is not linked from the public site, and nothing can be changed without the passcode.
What you save shows on the public site within about **10 seconds**, with no pull request and no redeploy:

| Public site | What it shows |
|---|---|
| **LIVE** tab | Every event marked *Live now*: the rounds ticked *Live now* (a two-team round is shown as *Team A vs Team B*), the event total so far, the overall standings and the latest results. A red dot on the tab means something is live. |
| **STANDINGS** tab | **Teams:** all eight teams ranked by tournament points; tap a team to see its points, placing, marks and bonus lines in every completed event. **Events:** every event that has scores, with its rounds, totals, placings, points and winner. |
| **Schedule** | Tapping an event opens its card: date, time, venue, status and the scores so far. Live events get a LIVE badge. |
| **Powers** tab | “Allotted to” shows the team chosen in the scoring site. |

## Opening the scoring site

1. Open the address above on a phone or laptop, enter the passcode and tap **Open**. With *Remember on this device* ticked, you stay logged in on that device.
2. **Log out** (top right) on shared devices.

## Scoring an event

1. **Event:** pick it from the list (grouped by day). ● = live, ✓ = completed, ◦ = something saved.
2. **Status:** *Upcoming* → *Live now* when it starts → *Completed* when the result is final.
   **Only completed events give tournament points.**
3. **On the schedule card:** the venue, and a time if it differs from the printed schedule.
4. **Teams taking part:** all teams are selected for a new event; tap a team to remove it. Invincibles’ marks are entered under Super Giants of Saveetha. A time per team is optional (e.g. performance slots).
5. **Rounds and marks:** one card per round (Prelims, Final, Match 1, …).
   * Type each team’s marks. Decimals are fine. An empty box means “not scored yet”.
   * **Who plays:** for a match, leave only the two teams that play. Teams not playing in a round show “—”.
   * Tick **Live now** on the round being played: it appears on the LIVE tab.
6. **Result** is calculated as you type: total marks per team, placing (highest total = 1st, equal totals share a placing) and points.
   For knockouts, or to break a tie, tick **Set placings by hand** and choose each team’s placing.
7. **Bonus points:** one line per jackpot or adjustment: team, points (use `-` to take points away), reason. Suggestions: *Jackpot*, *Jackpot (Double Dhamaka)*, *Jackpot transferred*, *Jackpot moved (Fortune’s Flip)*, *Penalty*.
8. Tap **Save** (bottom bar). “Unsaved changes” in the bar means it is not on the website yet.

If two people edit the same event, the second **Save** is refused with a message: choose *Load their version* or *Save mine over it*. Different events can be edited at the same time without any problem.

**Clear this event** (bottom of the page, tap twice) deletes everything saved for that event.

## Points that are not a scheduled event (money collection, cheering…)

1. In the **Event** list, choose **+ New points entry** (top group, *Other points*) and type a name, e.g. `Cheering (12 Dec)`.
2. Set the **Date**. Status starts as *Completed* and **The marks entered are the points** is already ticked.
3. Type each team’s points in the *Points* round (minus sign for deductions). Leave a box empty for a team that gets nothing.
4. **Save.** The entry appears in STANDINGS (team breakdown and *Events*) like an event, but not on the schedule.

Pick it again from the *Other points* group to correct it; **Delete this points entry** (tap twice) removes it.

The same tick box, **The marks entered are the points**, works for any scheduled event whose result is already in points (e.g. Banner Reveal): the numbers typed are added to the standings as they are, with no placing points.

## Superpowers

**Superpowers** tab: choose the team that holds each power and tap **Save superpowers**.

**Enigma:** tick *Enigma is active* to hide the holder’s scorecard. While it is on, the public site shows that team as *Hidden*: no marks, totals, points, bonus lines or overall total, and it is listed last in the standings. The numbers are removed before they leave the server, so they cannot be found in the page either. The scoring site still shows everything. Untick it when the power ends: everything reappears.

## Points rule

**Points rule** tab (applies to every completed event, recalculated at once when saved):

* **By placing** (default): 1st 50, 2nd 30, 3rd 20, others 0. Edit the numbers for 1st–8th.
* **Add up total marks:** a team’s tournament points are its total marks in each completed event.

Bonus lines are added on top in both cases. **Confirm this rule with the committee before the first result is entered.**

## Good to know

* The public site refreshes every 10 seconds, and Vercel serves the same answer to everyone for up to ~8 seconds, so allow up to ~20 seconds.
* **Do not rename events in `data.js` once they have scores.** An event’s scores are stored under its category and name; a renamed event starts empty (moving it to another date is fine).
* Changing the **passcode**: Vercel → project *ekagra-utsav26* → *Settings → Environment Variables* → `ADMIN_PASSCODE` → save → *Deployments* → ⋯ → *Redeploy*.
* Free-plan limits (Upstash Redis: 500,000 commands a month; Vercel: function calls) are far above what the festival needs, because every visitor shares the same cached answer.
