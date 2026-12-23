import { Fragment, useMemo, useState } from 'react';
import type { StructuredBlueprint } from '../types/training';

type TemplateToken =
  | { type: 'text'; value: string }
  | { type: 'slot'; id: string };

function parseTemplateTokens(template: string): TemplateToken[] {
  const parts = template.split(/(\{\{[a-zA-Z0-9_-]+\}\})/g);
  return parts
    .filter((part) => part.length > 0)
    .map((part) => {
      const match = /^\{\{([a-zA-Z0-9_-]+)\}\}$/.exec(part);
      if (match) {
        return { type: 'slot', id: match[1] };
      }
      return { type: 'text', value: part };
    });
}

interface InteractiveWorkbenchProps {
  blueprint: StructuredBlueprint;
  slotValues: Record<string, string>;
  slotBlockMap: Record<string, string>;
  onSlotChange: (
    nextSlotValues: Record<string, string>,
    nextSlotBlockMap: Record<string, string>,
  ) => void;
}

export function InteractiveWorkbench({
  blueprint,
  slotValues,
  slotBlockMap,
  onSlotChange,
}: InteractiveWorkbenchProps) {
  const tokens = useMemo(() => parseTemplateTokens(blueprint.template), [blueprint.template]);

  const orderedSlotIds = useMemo(
    () => blueprint.slots.map((slot) => slot.id),
    [blueprint.slots],
  );

  const slotMetaMap = useMemo(() => {
    const map = new Map<string, { hint: string; order: number }>();
    blueprint.slots.forEach((slot, idx) => {
      map.set(slot.id, { hint: slot.hint, order: idx + 1 });
    });
    return map;
  }, [blueprint.slots]);

  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(
    () => orderedSlotIds[0] ?? null,
  );

  const activeSlotId = useMemo(() => {
    if (selectedSlotId && orderedSlotIds.includes(selectedSlotId) && !slotValues[selectedSlotId]) {
      return selectedSlotId;
    }
    return orderedSlotIds.find((id) => !slotValues[id]) ?? null;
  }, [orderedSlotIds, selectedSlotId, slotValues]);

  const usedBlockIds = useMemo(
    () => new Set(Object.values(slotBlockMap)),
    [slotBlockMap],
  );

  const filledCount = useMemo(
    () => orderedSlotIds.filter((id) => Boolean(slotValues[id]?.trim())).length,
    [orderedSlotIds, slotValues],
  );

  const handleSelectBlock = (blockId: string, code: string) => {
    const targetSlotId =
      activeSlotId ?? orderedSlotIds.find((id) => !slotValues[id]) ?? null;
    if (!targetSlotId) return;

    const nextValues = { ...slotValues, [targetSlotId]: code };
    const nextBlockMap = { ...slotBlockMap, [targetSlotId]: blockId };
    onSlotChange(nextValues, nextBlockMap);

    const nextEmpty = orderedSlotIds.find((id) => id !== targetSlotId && !nextValues[id]) ?? null;
    setSelectedSlotId(nextEmpty);
  };

  const handleClearSlot = (slotId: string) => {
    const nextValues = { ...slotValues };
    const nextBlockMap = { ...slotBlockMap };
    delete nextValues[slotId];
    delete nextBlockMap[slotId];
    onSlotChange(nextValues, nextBlockMap);
    setSelectedSlotId(slotId);
  };

  const handleClozeInput = (slotId: string, value: string) => {
    const nextValues = { ...slotValues, [slotId]: value };
    onSlotChange(nextValues, slotBlockMap);
  };

  const handleResetSlots = () => {
    onSlotChange({}, {});
    setSelectedSlotId(orderedSlotIds[0] ?? null);
  };

  return (
    <div className="interactive-workbench">
      <div className="workbench-status-bar">
        <span className="workbench-progress">
          {blueprint.mode === 'parsons' ? '블록 조립' : '빈칸 채우기'} 진행:{' '}
          <strong>
            {filledCount} / {orderedSlotIds.length}
          </strong>
        </span>
        <button
          type="button"
          className="btn btn--secondary btn--sm"
          onClick={handleResetSlots}
          disabled={filledCount === 0}
        >
          모든 빈칸 초기화
        </button>
      </div>

      {blueprint.mode === 'parsons' && (
        <div className="block-bank">
          <div className="block-bank-title">
            코드 조각 은행 (조각을 클릭하면 활성 빈칸에 배치됩니다)
          </div>
          <div className="block-bank-list">
            {blueprint.blocks.map((block) => {
              const isUsed = usedBlockIds.has(block.id);
              return (
                <button
                  key={block.id}
                  type="button"
                  className={isUsed ? 'block-chip block-chip--used' : 'block-chip'}
                  onClick={() => handleSelectBlock(block.id, block.code)}
                  disabled={isUsed}
                >
                  <code>{block.code}</code>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="interactive-code-surface">
        <pre className="interactive-code-pre">
          {tokens.map((token, idx) => {
            if (token.type === 'text') {
              return <Fragment key={idx}>{token.value}</Fragment>;
            }

            const meta = slotMetaMap.get(token.id);
            const hint = meta?.hint ?? '빈칸';
            const order = meta?.order ?? idx + 1;
            const currentValue = slotValues[token.id] ?? '';

            if (blueprint.mode === 'parsons') {
              const isFilled = Boolean(currentValue);
              const isActive = !isFilled && activeSlotId === token.id;

              if (isFilled) {
                return (
                  <button
                    key={`${token.id}-${idx}`}
                    type="button"
                    className="slot-btn slot-btn--filled"
                    title="클릭하면 조각 은행으로 되돌립니다"
                    onClick={() => handleClearSlot(token.id)}
                  >
                    <code>{currentValue}</code>
                    <span className="slot-remove" aria-hidden="true">
                      ×
                    </span>
                  </button>
                );
              }

              return (
                <button
                  key={`${token.id}-${idx}`}
                  type="button"
                  className={isActive ? 'slot-btn slot-btn--active' : 'slot-btn'}
                  onClick={() => setSelectedSlotId(token.id)}
                >
                  [빈칸 {order}] {hint}
                </button>
              );
            }

            const inputSize = Math.min(
              Math.max(hint.length + 2, currentValue.length + 2, 12),
              48,
            );
            return (
              <input
                key={`${token.id}-${idx}`}
                type="text"
                className="cloze-input"
                size={inputSize}
                placeholder={hint}
                aria-label={`빈칸 ${order}: ${hint}`}
                value={currentValue}
                onChange={(e) => handleClozeInput(token.id, e.target.value)}
              />
            );
          })}
        </pre>
      </div>
    </div>
  );
}
