import type { ReactNode } from "react";
import { Modal, ModalHeader } from "@/components/ui/Modal";
import { SIDE_DOCK_MEDIA_QUERY } from "@/constants";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { ACCENT_BUTTONS } from "./settings-constants";

type SettingsFrameProps = {
  open: boolean;
  title: string;
  onBack?: () => void;
  onRequestClose: () => void;
  children: ReactNode;
};

export function SettingsFrame({
  open,
  title,
  onBack,
  onRequestClose,
  children,
}: SettingsFrameProps) {
  const docked = useMediaQuery(SIDE_DOCK_MEDIA_QUERY);
  return (
    <Modal
      open={open}
      onClose={onRequestClose}
      variant={docked ? "side" : "menu"}
      from="left"
      className={ACCENT_BUTTONS}
    >
      <ModalHeader title={title} onBack={onBack} onClose={onRequestClose} plain />
      {children}
    </Modal>
  );
}
