import type { StaticImageData } from 'next/image'
import { type CSSProperties, memo } from 'react'

import bijatykiLogo from '@/assets/bijatyki.png'
import discordLogo from '@/assets/discord.svg'
import { countdown, twoDigits } from '@/live-state/break'
import type { Snapshot } from '@/rooms/snapshot'

import { CANVAS_HEIGHT, CANVAS_WIDTH } from './Canvas'
import { BOLD_WEIGHT, overlayFont } from './font'

type Break = Snapshot['break']

/** Next gives an imported image as an object; Vite (in tests) as a URL. */
const bundledSrc = (asset: StaticImageData | string) =>
  typeof asset === 'string' ? asset : asset.src

/**
 * How often the overlay's clock ticks. A 1 s tick that lands just before a
 * whole second skips a countdown second whenever the timer runs a few ms
 * late; at 250 ms every second gets several ticks.
 */
export const CLOCK_TICK_MS = 250
const TIP_MS = 20_000
const MARQUEE_PX_PER_S = 80
const shadow = 'drop-shadow(10px 10px 10px #000)'
const full: CSSProperties = { position: 'absolute', inset: 0 }
/** The small line above the message, and the tips heading. */
const labelStyle: CSSProperties = {
  margin: 0,
  fontSize: 30,
  fontWeight: BOLD_WEIGHT,
  textTransform: 'uppercase',
  filter: shadow,
}

/**
 * Game art scrolling behind the break overlay. One set of images, scaled to
 * the full height, is repeated until the strip covers the width at every
 * point of the scroll, which moves by one set and starts over unseen.
 */
const Marquee = memo(function Marquee({ images }: { images: Break['marquee'] }) {
  const scaled = images.map((image) => ({
    ...image,
    width: Math.round((image.width * CANVAS_HEIGHT) / image.height),
  }))
  const setWidth = scaled.reduce((sum, image) => sum + image.width, 0)
  const sets = setWidth === 0 ? 0 : Math.ceil(CANVAS_WIDTH / setWidth) + 1
  return (
    // Black under the images, so the overlay is never see-through.
    <div
      data-testid="marquee"
      style={{ ...full, overflow: 'hidden', background: '#000', filter: 'grayscale(0.75)' }}
    >
      <div
        style={
          {
            display: 'flex',
            height: CANVAS_HEIGHT,
            '--marquee-shift': `-${setWidth}px`,
            animation:
              setWidth === 0
                ? undefined
                : `break-marquee ${setWidth / MARQUEE_PX_PER_S}s linear infinite`,
          } as CSSProperties
        }
      >
        {Array.from({ length: sets }, (_, set) =>
          scaled.map((image, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- library images come in their own size (0024)
            <img
              key={`${set}-${i}`}
              src={image.url}
              alt=""
              width={image.width}
              height={CANVAS_HEIGHT}
              style={{ flex: 'none' }}
            />
          )),
        )}
      </div>
    </div>
  )
})

/** Darkens the marquee and tints it with the theme's gradient. */
const Mask = memo(function Mask({ top, bottom }: { top: string; bottom: string }) {
  return (
    <>
      <div style={{ ...full, background: '#000', opacity: 0.7 }} />
      <div
        data-testid="break-gradient"
        style={{ ...full, background: `linear-gradient(to top, ${bottom}, ${top})`, opacity: 0.3 }}
      />
    </>
  )
})

const Tips = memo(function Tips({
  tips,
  heading,
  active,
}: {
  tips: string[]
  heading: string
  active: number
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32, width: '40%' }}>
      <p style={labelStyle}>{heading}</p>
      <div style={{ position: 'relative', height: 128 }}>
        {tips.map((tip, index) => (
          <p
            // Stacked, so the active tip fades in over the one fading out.
            key={index}
            data-testid="tip"
            style={{
              position: 'absolute',
              margin: 0,
              fontSize: 20,
              filter: shadow,
              opacity: index === active ? 1 : 0,
              transition: 'opacity 700ms',
            }}
          >
            {tip}
          </p>
        ))}
      </div>
    </div>
  )
})

function MessageText({ above, text }: { above?: string; text: string }) {
  return (
    // 64 below: the old app nested two `mb-8` blocks here (issue 12).
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32, marginBottom: 64 }}>
      {above && <p style={labelStyle}>{above}</p>}
      <p
        data-testid="break-message"
        style={{
          margin: 0,
          fontSize: 192,
          lineHeight: '160px',
          fontWeight: BOLD_WEIGHT,
          filter: shadow,
        }}
      >
        {text}
      </p>
    </div>
  )
}

function Message({ breakState, serverNow }: { breakState: Break; serverNow: number }) {
  if (breakState.messageType === 'custom') {
    return <MessageText above={breakState.customAbove} text={breakState.customText} />
  }
  if (breakState.messageType === 'timer' && breakState.timerTarget) {
    const left = countdown(breakState.timerTarget, serverNow)
    // At zero the timer gives way to the default message (O4).
    if (left !== 'done') {
      return (
        <MessageText
          above={breakState.texts.timerPrefix}
          text={`${left.h}:${twoDigits(left.m)}:${twoDigits(left.s)}`}
        />
      )
    }
  }
  return <MessageText text={breakState.texts.defaultMessage} />
}

const Footer = memo(function Footer({ text }: { text: string }) {
  return (
    <div
      style={{
        display: 'flex',
        flex: 1,
        justifyContent: 'flex-end',
        alignItems: 'center',
        gap: 16,
      }}
    >
      <p style={{ margin: 0, fontSize: 20, filter: shadow }}>{text}</p>
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed asset on a fixed canvas */}
      <img src={bundledSrc(discordLogo)} alt="Discord" style={{ height: 56, filter: shadow }} />
    </div>
  )
})

/**
 * The break overlay, drawn from the room's snapshot. `serverNow` is the
 * server's clock (0010), which drives the countdown and the tip on screen.
 * Sections are memoized on their slice of the snapshot, and the feed keeps
 * unchanged slices as the same objects, so a scoreboard save restarts
 * nothing here (0036).
 */
export function BreakOverlay({ snapshot, serverNow }: { snapshot: Snapshot; serverNow: number }) {
  const breakState = snapshot.break
  // Derived from the clock: no timer of its own to restart (issue 07, Decisions).
  const activeTip = breakState.tips.length
    ? Math.floor(serverNow / TIP_MS) % breakState.tips.length
    : 0
  return (
    <div style={{ ...full, ...overlayFont, color: snapshot.colors.text }}>
      <Marquee images={breakState.marquee} />
      <Mask top={snapshot.colors.breakGradientTop} bottom={snapshot.colors.breakGradientBottom} />
      <div
        style={{
          ...full,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 64,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a bundled image or a library URL (issue 07, Decisions) */}
        <img
          src={breakState.mainLogo?.url ?? bundledSrc(bijatykiLogo)}
          alt="Main logo"
          style={{ height: 256, width: 'auto', alignSelf: 'flex-start', filter: shadow }}
        />
        <div>
          {breakState.showMessage && <Message breakState={breakState} serverNow={serverNow} />}
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            {/* A room with no tips shows no heading over an empty space. */}
            {breakState.showTips && breakState.tips.length > 0 && (
              <Tips
                tips={breakState.tips}
                heading={breakState.texts.tipsHeading}
                active={activeTip}
              />
            )}
            <Footer text={breakState.texts.footer} />
          </div>
        </div>
      </div>
    </div>
  )
}
