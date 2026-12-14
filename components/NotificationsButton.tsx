"use client";

import { useEffect, useRef, useState } from "react";
import { removePushSubscription, savePushSubscription, sendTestPush } from "@/app/reminder-actions";
import { buzz, canVibrate, isIPhone, playAlarm, setSoundOn, setVibrateOn, soundOn, vibrateOn } from "@/lib/alarm";
import { BellIcon, XIcon } from "./icons";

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
        className={`btn-icon relative ${on ? "text-indigo-600 dark:text-indigo-400" : ""}`}
        aria-label="Notifications"
        title="Notifications"
        onClick={() => setOpen(true)}
      >
        <BellIcon />
        {on && <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-indigo-500" />}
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
      className={`relative h-6 w-10 shrink-0 cursor-pointer rounded-full transition ${on ? "bg-indigo-600" : "bg-neutral-300 dark:bg-neutral-600"}`}
    >
      <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition ${on ? "translate-x-4" : ""}`} />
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

  const row = "flex items-center gap-3";
  const action = "btn btn-ghost -my-2 min-h-10 px-3 text-sm";
  return (
    <div className="space-y-3 rounded-xl bg-neutral-100 p-3 dark:bg-neutral-800">
      <div className={row}>
        <Switch
          on={sound}
          label="Chime when a card pops up"
          onToggle={() => {
            setSoundOn(!sound);
            setSound(!sound);
            setNote(null);
          }}
        />
        <span className="flex-1 text-sm font-medium">Chime</span>
        <button className={action} onClick={playSound}>
          Play
        </button>
      </div>
      {phone === "android" && (
        <div className={row}>
          <Switch
            on={vibrate}
            label="Vibrate when a card pops up"
            onToggle={() => {
              setVibrateOn(!vibrate);
              setVibrate(!vibrate);
              setNote(null);
            }}
          />
          <span className="flex-1 text-sm font-medium">Vibrate</span>
          <button className={action} onClick={tryVibrate}>
            Try
          </button>
        </div>
      )}
      {phone === "iphone" && (
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          iPhones don&apos;t let web apps vibrate. Reminder notifications buzz instead: Settings → Sounds &amp; Haptics.
        </p>
      )}
      {note && <p className="text-xs text-neutral-500 dark:text-neutral-400">{note}</p>}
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

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      className="m-auto w-[calc(100%-1.5rem)] max-w-sm rounded-3xl bg-white p-0 text-neutral-900 shadow-2xl backdrop:bg-neutral-950/40 dark:bg-neutral-900 dark:text-neutral-100"
    >
      <div className="space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Reminders</h2>
          <button className="btn-icon -mr-2" aria-label="Close" onClick={() => ref.current?.close()}>
            <XIcon />
          </button>
        </div>

        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Cards you rate (or set a time for with the clock) pop up here with a chime when they&apos;re due. Turn on
          notifications to get them on this device even when the app is closed.
        </p>

        <AlertSettings />

        {status === "checking" && <p className="text-sm text-neutral-500">Checking this device…</p>}

        {status === "install-ios" && (
          <ol className="list-decimal space-y-1 rounded-xl bg-indigo-50 py-3 pr-3 pl-8 text-sm dark:bg-indigo-950/40">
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
          <p className="rounded-xl bg-neutral-100 p-3 text-sm dark:bg-neutral-800">
            This browser can't receive notifications. Due cards will still pop up while the app is open.
          </p>
        )}

        {status === "blocked" && (
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            Notifications are blocked for this site. Allow them in your browser or phone settings, then come back here.
          </p>
        )}

        {status === "off" && (
          <button className="btn btn-primary w-full" disabled={busy} onClick={turnOn}>
            {busy ? "Turning on…" : "Turn on notifications"}
          </button>
        )}

        {status === "on" && (
          <div className="space-y-2">
            <p className="flex items-center gap-2 text-sm font-medium text-green-700 dark:text-green-400">
              <span className="h-2 w-2 rounded-full bg-green-500" /> On for this device
            </p>
            <div className="flex gap-2">
              <button className="btn btn-secondary flex-1" disabled={busy} onClick={test}>
                Send a test
              </button>
              <button className="btn btn-ghost" disabled={busy} onClick={turnOff}>
                Turn off
              </button>
            </div>
          </div>
        )}

        {message && <p className="text-sm text-neutral-600 dark:text-neutral-300">{message}</p>}
      </div>
    </dialog>
  );
}
