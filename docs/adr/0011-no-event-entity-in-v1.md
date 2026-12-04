# v1 has no Event entity

Rooms and the library stand alone in v1. The future timetable, webpage, Discord bot and info screen will most likely share an **Event** entity. It can be added later and can reference rooms and library assets without changing them. Rooms must therefore not depend on an event existing.

## Considered Options

- **A minimal Event entity in v1 that rooms belong to.** Rejected: no v1 feature uses it, and adding it later won't require changing rooms.
