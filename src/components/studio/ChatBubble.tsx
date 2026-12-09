import React from 'react';
import { RefreshCw } from 'lucide-react';
import type { ChatMessage } from '../../types/novix';
import { AIStatusIndicator } from './AIStatusIndicator';

interface ChatBubbleProps {
  message: ChatMessage;
  onRegenerate?: () => void;
  onInspectCode?: () => void;
  onOpenPreview?: () => void;
  isLastAssistant?: boolean;
  disabled?: boolean;
}

export const ChatBubble: React.FC<ChatBubbleProps> = ({
  message,
  onRegenerate,
  onInspectCode,
  onOpenPreview,
  isLastAssistant = false,
  disabled = false,
}) => {
  const isUser = message.role === 'user';
  const isError =
    message.status === 'generation_failed' || message.status === 'validation_error';

  const timeLabel = new Date(message.timestamp).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[86%] sm:max-w-[75%] rounded-2xl rounded-br-md bg-[#183D32]/85 border border-[#00D99A]/25 px-4 py-3 text-sm text-[#F7F5EF]">
          {message.attachmentDataUrl && (
            <img
              src={message.attachmentDataUrl}
              alt={message.attachmentName || 'Attached reference'}
              className="w-full max-h-40 object-cover rounded-xl mb-2.5 border border-[#A8B9A5]/20"
            />
          )}
          <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
          <p className="mt-1.5 text-[11px] text-[#A8B9A5] text-right tabular-nums">{timeLabel}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <div
        className={`max-w-[92%] sm:max-w-[82%] rounded-2xl rounded-bl-md px-4 py-3.5 border ${
          isError
            ? 'bg-[#251313]/90 border-[#EF4444]/35'
            : 'bg-[#111914] border-[#A8B9A5]/15'
        }`}
      >
        {message.status && (
          <div className="mb-2 flex items-center justify-between gap-3">
            <AIStatusIndicator status={message.status} />
            <span className="text-[11px] text-[#9EAD9F] tabular-nums">{timeLabel}</span>
          </div>
        )}

        <p className="text-sm text-[#F7F5EF] leading-relaxed whitespace-pre-wrap">
          {message.content}
        </p>

        {message.changedFiles && message.changedFiles.length > 0 && (
          <div className="mt-2.5 pt-2.5 border-t border-[#A8B9A5]/12 text-xs text-[#9EAD9F]">
            <span className="text-[#A8B9A5] font-medium">Files updated: </span>
            <span className="font-mono-code text-[#70F0C2]">
              {message.changedFiles.join(' · ')}
            </span>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {!isError && onOpenPreview && (
            <button
              type="button"
              onClick={onOpenPreview}
              className="min-h-[36px] px-3 rounded-lg bg-[#18221C] hover:bg-[#202B24] border border-[#A8B9A5]/20 text-xs font-medium text-[#F7F5EF] transition-colors cursor-pointer"
            >
              View Preview
            </button>
          )}
          {!isError && onInspectCode && (
            <button
              type="button"
              onClick={onInspectCode}
              className="min-h-[36px] px-3 rounded-lg bg-[#18221C] hover:bg-[#202B24] border border-[#A8B9A5]/20 text-xs font-medium text-[#9EAD9F] hover:text-[#F7F5EF] transition-colors cursor-pointer"
            >
              Inspect Code
            </button>
          )}
          {isLastAssistant && onRegenerate && (
            <button
              type="button"
              disabled={disabled}
              onClick={onRegenerate}
              className="min-h-[36px] px-3 rounded-lg hover:bg-[#202B24] text-xs font-medium text-[#9EAD9F] hover:text-[#00D99A] inline-flex items-center gap-1.5 transition-colors disabled:opacity-40 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Regenerate</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
