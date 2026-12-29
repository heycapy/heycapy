// What the lock screen card of an alarm opens, written by AlarmCard.swift
const LINK = /^heycapy:\/\/alarm\?bucket=(\d+)&item=([\w-]+)$/;

export function readAlarmLink(url: string): { bucket: string; item: string } | null {
  const [, bucket, item] = LINK.exec(url) ?? [];
  return bucket && item ? { bucket, item } : null;
}
