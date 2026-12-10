# 14 Load test

Status: todo
Covers: X3
Depends on: 08

Prove that the VPS holds a busy event before the first one.

## What to build

- A script, kept in the repo, that runs against the deployed app: about 10 rooms × 30 overlay feeds (about 300 connections) plus steady dashboard saves, at the limits in 0016. Pick the tool in this issue.
- The script measures update latency: the time from a save to the event arriving on the feeds.
- Run it against `test.krkfgc.pl` from a machine outside the VPS, and watch CPU and memory with `docker stats`.
- The feed caps (30 per room, 20 per IP) mean the script needs several source IPs or a test-only setting; decide which in this issue.

## Acceptance checks

- [ ] The run holds about 300 feeds for at least 10 minutes with no dropped connections.
- [ ] CPU and memory stay at acceptable levels, and update latency stays low. Record the numbers in this issue.
