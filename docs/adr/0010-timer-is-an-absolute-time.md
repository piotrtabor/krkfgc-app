# The break timer stores an absolute time

The dashboard keeps the HH:MM + "tomorrow" inputs. The server turns them into an absolute timestamp in Europe/Warsaw time, and that timestamp is what gets stored. Overlays count down to it, correcting for the difference between their clock and the server's. This replaces the current app's countdown, which depended on the clock of the PC running OBS and wrapped around after 24 hours.

## Considered Options

- **Keeping hour/minute/tomorrow as stored values and counting down on the client's clock (today's design).** Rejected: the result depends on the clock of the PC running OBS and wraps around after 24 hours.
- **A countdown duration ("in 30 minutes").** Rejected: it drifts every time an overlay reloads.
