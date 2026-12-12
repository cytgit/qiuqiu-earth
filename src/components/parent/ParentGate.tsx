import * as Switch from '@radix-ui/react-switch';
import { Trash2, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { Modal } from '../ui/Modal';

type ParentGateProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  soundOn: boolean;
  onSoundChange: (value: boolean) => void;
  onClearProgress: () => void;
};

export function ParentGate({
  open,
  onOpenChange,
  soundOn,
  onSoundChange,
  onClearProgress,
}: ParentGateProps) {
  const [confirmingClear, setConfirmingClear] = useState(false);

  return (
    <Modal
      open={open}
      onOpenChange={(nextOpen) => {
        setConfirmingClear(false);
        onOpenChange(nextOpen);
      }}
      title="家长设置"
      description="这里只保留声音、内容来源和本地进度设置。"
      className="parent-gate-modal"
    >
      <div className="parent-setting">
        <span className="parent-setting__icon" aria-hidden="true">
          <Volume2 size={22} strokeWidth={1.75} />
        </span>
        <div className="parent-setting__copy">
          <strong>声音</strong>
          <span>关闭后知识卡只显示文字。</span>
        </div>
        <Switch.Root
          className="parent-switch"
          checked={soundOn}
          onCheckedChange={onSoundChange}
          aria-label="声音开关"
        >
          <Switch.Thumb className="parent-switch__thumb" />
        </Switch.Root>
      </div>

      <div className="parent-source-note">
        <strong>内容来源</strong>
        <p>首版内容参考 NASA、WWF、USGS、Smithsonian 等公开资料，每条知识卡内附具体来源链接。</p>
      </div>

      <div className="parent-danger-zone">
        <div>
          <strong>清除探索进度</strong>
          <p>会删除已经收集的印章。应用中的知识内容不会删除。</p>
        </div>
        {confirmingClear ? (
          <div className="parent-danger-zone__confirm">
            <button
              type="button"
              className="parent-danger-zone__cancel"
              onClick={() => setConfirmingClear(false)}
            >
              先不清除
            </button>
            <button
              type="button"
              className="parent-danger-zone__clear"
              onClick={() => {
                onClearProgress();
                setConfirmingClear(false);
                onOpenChange(false);
              }}
            >
              确认清除进度
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="parent-danger-zone__clear"
            onClick={() => setConfirmingClear(true)}
          >
            <Trash2 size={18} strokeWidth={1.75} aria-hidden="true" />
            清除探索进度
          </button>
        )}
      </div>
    </Modal>
  );
}
