import { TODAY } from "@/buckets/constants";

// What a tap on the home screen widget opens, written by BucketView.swift
const LINK = /^heycapy:\/\/widget\?bucket=(\d+|today)(&add=1)?$/;

type WidgetTarget = {
  bucket: string;
  // What the add drawer is opened with, when the plus was tapped
  add?: { bucket: string } | { from: string };
};

export function readWidgetLink(url: string): WidgetTarget | null {
  const [, bucket, adds] = LINK.exec(url) ?? [];
  if (!bucket) return null;
  if (!adds) return { bucket };
  return { bucket, add: bucket === TODAY ? { from: TODAY } : { bucket } };
}
