"use client";

import { useEffect, useRef, useState } from "react";
import { removePushSubscription, savePushSubscription, sendTestPush } from "@/app/reminder-actions";
import { buzz, canVibrate, isIPhone, playAlarm, setSoundOn, setVibrateOn, soundOn, vibrateOn } from "@/lib/alarm";
import { DialogFooter, DialogHeader, IconTile, dialogClass } from "./Dialog";
import { BellIcon, PhoneIcon, VolumeIcon } from "./icons";

type Status = "checking" | "unsupported" | "install-ios" | "blocked" | "off" | "on";

function urlBase64ToUint8Array(base64: string) {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

async function currentStatus(): Promise<{ status: Status; sub: PushSubscription | null }> {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const installed =
    window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone;
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return { status: ios && !installed ? "install-ios" : "unsupported", sub: null };
  }
  if (Notification.permission === "denied") return { status: "blocked", sub: null };
  const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  const sub = await reg.pushManager.getSubscription();
  return { status: sub ? "on" : "off", sub };
}

// Bell button + popup to turn reminders on/off for this device.
export default function NotificationsButton() {
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(false);

  useEffect(() => {
    currentStatus()
      .then((s) => setOn(s.status === "on"))
      .catch(() => {});
  }, [open]);

  return (
    <>
      <button
        className={`btn-icon relative ${on ? "text-ink" : ""}`}
        aria-label="Notifications"
        title="Notifications"
        onClick={() => setOpen(true)}
      >
        <BellIcon />
        {on && <span className="absolute top-2 right-2 h-[7px] w-[7px] rounded-full bg-easy ring-2 ring-canvas" />}
      </button>
      {open && <NotificationsDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function Switch({ on, label, onToggle }: { on: boolean; label: string; onToggle: () => void }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onToggle}
      className={`relative h-[26px] w-[44px] shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${on ? "bg-ink" : "bg-ink/15"}`}
    >
      <span
        className={`absolute top-[3px] left-[3px] h-5 w-5 rounded-full shadow-[0_1px_3px_rgb(0_0_0/0.25)] transition-transform duration-250 ease-[var(--ease-spring)] ${
          on ? "translate-x-[18px] bg-on-ink" : "bg-white dark:bg-ink-soft"
        }`}
      />
    </button>
  );
}

// How a due card gets your attention in the app: chime, and vibration on phones that allow it (remembered per device).
function AlertSettings() {
  const [sound, setSound] = useState(true);
  const [vibrate, setVibrate] = useState(true);
  const [phone, setPhone] = useState<"android" | "iphone" | null>(null);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    setSound(soundOn());
    setVibrate(vibrateOn());
    setPhone(canVibrate() ? "android" : isIPhone() ? "iphone" : null);
  }, []);

  const playSound = async () => {
    const played = await playAlarm({ force: true });
    setNote(played ? "Turn your volume up if that was quiet." : "Your browser blocked the sound. Tap anywhere on the page, then try again.");
  };
  const tryVibrate = () => {
    const ok = buzz({ force: true });
    setNote(ok ? "Felt nothing? Turn on vibration in your phone's settings (and check Do Not Disturb)." : "Your phone blocked it. Tap anywhere on the page, then try again.");
  };

  const action = "btn btn-ghost -my-2 min-h-9 rounded-full px-3 text-[13px]";
  return (
    <div className="space-y-2">
      <SectionLabel>In the app</SectionLabel>
      <div className="divide-y divide-line overflow-hidden rounded-2xl bg-surface ring-1 ring-line shadow-[var(--shadow-xs)]">
        <SettingRow icon={<VolumeIcon />} title="Chime" text="Plays when a card pops up">
          <button className={action} onClick={playSound}>
            Play
          </button>
          <Switch
            on={sound}
            label="Chime when a card pops up"
            onToggle={() => {
              setSoundOn(!sound);
              setSound(!sound);
              setNote(null);
            }}
          />
        </SettingRow>
        {phone === "android" && (
          <SettingRow icon={<PhoneIcon />} title="Vibrate" text="Buzzes when a card pops up">
            <button className={action} onClick={tryVibrate}>
              Try
            </button>
            <Switch
              on={vibrate}
              label="Vibrate when a card pops up"
              onToggle={() => {
                setVibrateOn(!vibrate);
                setVibrate(!vibrate);
                setNote(null);
              }}
            />
          </SettingRow>
        )}
      </div>
      {phone === "iphone" && (
        <p className="px-1 text-xs text-muted">
          iPhones don&apos;t let web apps vibrate. Reminder notifications buzz instead: Settings → Sounds &amp; Haptics.
        </p>
      )}
      {note && <p className="px-1 text-xs text-muted">{note}</p>}
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="eyebrow px-1">{children}</p>;
}

function SettingRow({ icon, title, text, children }: { icon: React.ReactNode; title: string; text: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <IconTile tone="slate" size="h-9 w-9">
        {icon}
      </IconTile>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-tight font-medium">{title}</p>
        <div className="mt-0.5 text-[12.5px] text-muted">{text}</div>
      </div>
      {children}
    </div>
  );
}

function NotificationsDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<Status>("checking");
  const [sub, setSub] = useState<PushSubscription | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    ref.current?.showModal();
    currentStatus()
      .then((s) => {
        setStatus(s.status);
        setSub(s.sub);
      })
      .catch(() => setStatus("unsupported"));
  }, []);

  const turnOn = async () => {
    setBusy(true);
    setMessage(null);
    try {
      // Must run straight from the tap (iPhone requirement).
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "blocked" : "off");
        return;
      }
      const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!key) throw new Error("NEXT_PUBLIC_VAPID_PUBLIC_KEY isn't set.");
      const reg = await navigator.serviceWorker.ready;
      const newSub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key) });
      const error = await savePushSubscription(JSON.parse(JSON.stringify(newSub)));
      if (error) throw new Error(error);
      setSub(newSub);
      setStatus("on");
      setMessage("Done. Due cards will now reach this device.");
    } catch (e) {
      setMessage(`Couldn't turn them on: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    setBusy(true);
    if (sub) {
      await removePushSubscription(sub.endpoint);
      await sub.unsubscribe().catch(() => {});
    }
    setSub(null);
    setStatus("off");
    setMessage(null);
    setBusy(false);
  };

  const test = async () => {
    setBusy(true);
    setMessage("Sending…");
    try {
      const result = await sendTestPush();
      setMessage(
        result.startsWith("Sent")
          ? `${result} It should appear within a few seconds. If it doesn't, check that notifications are allowed for this browser in your phone or computer settings (and Focus / Do Not Disturb is off).`
          : result,
      );
    } catch (e) {
      setMessage(`Couldn't send: ${(e as Error).message || "the server didn't answer"}. Try again in a moment.`);
    } finally {
      setBusy(false);
    }
  };

  const pill =
    status === "on"
      ? ["On", "bg-easy-soft text-easy ring-easy/20"]
      : status === "blocked"
        ? ["Blocked", "bg-ember-soft text-ember ring-ember/20"]
        : status === "checking"
          ? null
          : ["Off", "bg-surface-2 text-muted ring-line"];

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      className={dialogClass("max-w-md")}
    >
      <DialogHeader icon={<BellIcon />} title="Reminders" subtitle="How due cards reach you" onClose={() => ref.current?.close()} />

      <div className="space-y-5 px-6 pb-6">
        <AlertSettings />

        <div className="space-y-2">
          <SectionLabel>On this device</SectionLabel>
          <div className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line shadow-[var(--shadow-xs)]">
            <SettingRow
              icon={<BellIcon />}
              title="Notifications"
              text={status === "on" ? "On for this device" : "Get due cards even when the app is closed"}
            >
              {pill && <span className={`chip ring-1 ${pill[1]}`}>{pill[0]}</span>}
            </SettingRow>

            {status === "checking" && <p className="border-t border-line px-4 py-3 text-sm text-muted">Checking this device…</p>}

            {status === "install-ios" && (
              <ol className="list-decimal space-y-1 border-t border-line bg-surface-2/70 py-3 pr-4 pl-9 text-sm marker:text-muted">
                <li>
                  Tap the <strong>Share</strong> button in Safari.
                </li>
                <li>
                  Choose <strong>Add to Home Screen</strong>.
                </li>
                <li>Open Flashcards from your home screen, then tap the bell again.</li>
              </ol>
            )}

            {status === "unsupported" && (
              <p className="border-t border-line px-4 py-3 text-sm text-muted">
                This browser can&apos;t receive notifications. Due cards will still pop up while the app is open.
              </p>
            )}

            {status === "blocked" && (
              <p className="border-t border-line bg-ember-soft px-4 py-3 text-sm text-ink-soft">
                Notifications are blocked for this site. Allow them in your browser or phone settings, then come back here.
              </p>
            )}
          </div>
        </div>

        {message && <p className="page-in rounded-xl bg-surface-2 px-4 py-3 text-[13px] leading-relaxed text-ink-soft ring-1 ring-line">{message}</p>}
      </div>

      {(status === "off" || status === "on") && (
        <DialogFooter>
          {status === "off" ? (
            <button className="btn btn-primary min-h-11 w-full" disabled={busy} onClick={turnOn}>
              {busy ? "Turning on…" : "Turn on notifications"}
            </button>
          ) : (
            <>
              <button className="btn btn-ghost min-h-11 px-4" disabled={busy} onClick={turnOff}>
                Turn off
              </button>
              <button className="btn btn-secondary ml-auto min-h-11 flex-1 px-4 sm:flex-none" disabled={busy} onClick={test}>
                Send a test
              </button>
            </>
          )}
        </DialogFooter>
      )}
    </dialog>
  );
}
