"use client";

import { useId, useMemo, useState } from "react";
import { Minus, PencilLine, Plus, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FloorSpec, PlannerPlan } from "../lib/api";
import { PLANNER_STEPS } from "../lib/planner-steps";

type Draft = Record<string, { rooms: string[]; notes: string }>;

// Mirrors NOTES_MAX_LENGTH in the backend's floor-plan-prompt.ts, which
// truncates anything longer before it reaches the image model.
const NOTES_MAX_LENGTH = 300;

const BASIC_ROOMS = [
  "Living room",
  "Dining",
  "Kitchen",
  "Bedroom",
  "Bathroom",
  "Family lounge",
  "Staircase lobby",
];

const ROOM_SUGGESTIONS = [
  ...BASIC_ROOMS,
  ...PLANNER_STEPS.flatMap((step) =>
    step.id === "specials" && step.kind === "multi"
      ? step.options.map((option) => option.label)
      : []
  ),
];

const isBedroom = (room: string) => /bedroom/i.test(room);
const sameRoom = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

// The plan's room schedule, per floor — and, in revise mode, its editor. Rooms
// can be removed, added or moved between floors; applying redraws only the
// floors that actually changed.
export function FloorSpaces({
  plan,
  floorSpecs,
  disabled,
  onRevise,
}: {
  plan: PlannerPlan;
  // The last applied revision, for the per-floor notes the plan does not carry.
  floorSpecs?: FloorSpec[];
  disabled?: boolean;
  onRevise?: (floorSpecs: FloorSpec[], changed: string[]) => void;
}) {
  const listId = useId();
  const [draft, setDraft] = useState<Draft | null>(null);

  const floors = useMemo(() => {
    const labels = plan.floors.length
      ? plan.floors
      : [...new Set(plan.rooms.map((room) => room.floor || "General"))];
    return labels.map((label) => ({
      label,
      rooms: plan.rooms.filter((room) => (room.floor || "General") === label),
    }));
  }, [plan.floors, plan.rooms]);

  const original = useMemo<Draft>(
    () =>
      Object.fromEntries(
        floors.map((floor) => [
          floor.label,
          {
            rooms: floor.rooms.map((room) => room.name),
            notes: floorSpecs?.find((spec) => spec.floor === floor.label)?.notes ?? "",
          },
        ])
      ),
    [floors, floorSpecs]
  );

  // Without the plan's own floor list there are no stable labels to revise.
  const canRevise = !!onRevise && plan.floors.length > 0;
  if (floors.length === 0) return null;

  const changed = draft
    ? floors
        .map((floor) => floor.label)
        .filter(
          (label) =>
            draft[label].rooms.join("\n") !== original[label].rooms.join("\n") ||
            draft[label].notes.trim() !== original[label].notes
        )
    : [];
  // Explicit floors with no rooms anywhere read as "no revision" to the backend,
  // which would quietly auto-allocate the house again.
  const isEmpty = !!draft && floors.every((floor) => draft[floor.label].rooms.length === 0);

  const setRooms = (label: string, update: (rooms: string[]) => string[]) =>
    setDraft((current) =>
      current
        ? { ...current, [label]: { ...current[label], rooms: update(current[label].rooms) } }
        : current
    );

  const addRoom = (label: string, name: string) => {
    const room = name.trim();
    if (!room) return;
    setRooms(label, (rooms) =>
      rooms.some((existing) => sameRoom(existing, room)) ? rooms : [...rooms, room]
    );
  };

  const addBedroom = (label: string) => {
    if (!draft) return;
    const taken = Object.values(draft).flatMap((floor) => floor.rooms);
    let n = taken.filter(isBedroom).length + 1;
    while (taken.some((room) => sameRoom(room, `Bedroom ${n}`))) n += 1;
    addRoom(label, `Bedroom ${n}`);
  };

  const removeBedroom = (label: string) =>
    setRooms(label, (rooms) => {
      const last = rooms.findLastIndex(isBedroom);
      return last < 0 ? rooms : rooms.filter((_, index) => index !== last);
    });

  const apply = () => {
    if (!draft || !onRevise || changed.length === 0 || isEmpty) return;
    onRevise(
      floors.map(({ label }) => {
        const notes = draft[label].notes.trim();
        return { floor: label, rooms: draft[label].rooms, ...(notes ? { notes } : {}) };
      }),
      changed
    );
    setDraft(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-[18px] font-bold text-white tracking-tight">Spaces by floor</h3>
          <p className="mt-1 text-[13px] text-white/50">
            {draft
              ? "Remove, add or move rooms. Only the floors you change are redrawn."
              : "Not quite right? Revise any floor without regenerating the whole plan."}
          </p>
        </div>
        {canRevise && !draft && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setDraft(original)}
            className="h-10 px-5 rounded-full border border-[#C9923B]/60 bg-[#1E1A12] text-[#C9A24D] text-[13px] font-semibold flex items-center gap-2 hover:border-[#C9923B] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <PencilLine className="size-4" />
            Revise floors
          </button>
        )}
      </div>

      <datalist id={listId}>
        {ROOM_SUGGESTIONS.map((room) => (
          <option key={room} value={room} />
        ))}
      </datalist>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {floors.map((floor) => {
          const edit = draft?.[floor.label];
          const isChanged = changed.includes(floor.label);

          return (
            <div
              key={floor.label}
              className={cn(
                "flex flex-col bg-[#121214]/60 rounded-2xl border overflow-hidden transition-colors",
                isChanged ? "border-[#C9A24D]/60" : "border-white/5"
              )}
            >
              <div className="px-5 py-3 border-b border-white/5 bg-[#161618] flex items-center justify-between gap-2">
                <span className="text-[12px] font-bold text-[#C9A24D] uppercase tracking-widest">
                  {floor.label}
                </span>
                {isChanged && (
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#C9A24D]/80">
                    Will redraw
                  </span>
                )}
              </div>

              {edit ? (
                <div className="p-4 flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-medium text-white/70">Bedrooms</span>
                    <div className="flex items-center gap-3">
                      <StepperButton
                        label={`Remove a bedroom from ${floor.label}`}
                        disabled={!edit.rooms.some(isBedroom)}
                        onClick={() => removeBedroom(floor.label)}
                      >
                        <Minus className="size-3.5" />
                      </StepperButton>
                      <span className="w-4 text-center text-[15px] font-bold text-white tabular-nums">
                        {edit.rooms.filter(isBedroom).length}
                      </span>
                      <StepperButton
                        label={`Add a bedroom to ${floor.label}`}
                        onClick={() => addBedroom(floor.label)}
                      >
                        <Plus className="size-3.5" />
                      </StepperButton>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 min-h-8">
                    {edit.rooms.length === 0 && (
                      <span className="text-[12px] text-white/30">No rooms - open space.</span>
                    )}
                    {edit.rooms.map((room) => (
                      <span
                        key={room}
                        className="inline-flex items-center gap-1 pl-3 pr-1 h-8 rounded-full bg-white/5 border border-white/10 text-[13px] font-medium text-white/90"
                      >
                        {room}
                        <button
                          type="button"
                          aria-label={`Remove ${room} from ${floor.label}`}
                          onClick={() =>
                            setRooms(floor.label, (rooms) => rooms.filter((r) => r !== room))
                          }
                          className="size-6 rounded-full flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
                        >
                          <X className="size-3" />
                        </button>
                      </span>
                    ))}
                  </div>

                  <form
                    className="flex gap-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const input = event.currentTarget.elements.namedItem("room");
                      if (!(input instanceof HTMLInputElement)) return;
                      addRoom(floor.label, input.value);
                      input.value = "";
                    }}
                  >
                    <input
                      name="room"
                      list={listId}
                      maxLength={40}
                      placeholder="Add a room, e.g. Sauna"
                      aria-label={`Add a room to ${floor.label}`}
                      className="min-w-0 flex-1 h-9 rounded-lg border border-white/10 bg-black/30 px-3 text-[13px] text-white placeholder:text-white/25 focus:outline-none focus:border-[#C9A24D]/50"
                    />
                    <button
                      type="submit"
                      className="h-9 px-3 rounded-lg border border-white/10 text-[12px] font-semibold text-white/70 hover:text-white hover:border-white/25 cursor-pointer transition-colors"
                    >
                      Add
                    </button>
                  </form>

                  <textarea
                    value={edit.notes}
                    maxLength={NOTES_MAX_LENGTH}
                    rows={2}
                    onChange={(event) =>
                      setDraft((current) =>
                        current
                          ? {
                              ...current,
                              [floor.label]: { ...current[floor.label], notes: event.target.value },
                            }
                          : current
                      )
                    }
                    placeholder="Anything specific for this floor? e.g. bedroom facing east"
                    aria-label={`Notes for ${floor.label}`}
                    className="w-full resize-none rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-[13px] text-white placeholder:text-white/25 focus:outline-none focus:border-[#C9A24D]/50"
                  />
                </div>
              ) : (
                <div className="p-3 flex flex-col gap-1">
                  {floor.rooms.length === 0 && (
                    <span className="px-3 py-2 text-[13px] text-white/30">Open space</span>
                  )}
                  {floor.rooms.map((room, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/5 transition-colors"
                    >
                      <span className="text-[14px] font-medium text-white/90">
                        {room.name || "Room"}
                      </span>
                      {room.size && (
                        <span className="text-[12px] font-mono text-white/40">{room.size}</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {draft && (
        <div className="flex flex-wrap items-center justify-end gap-3">
          <span className="mr-auto text-[13px] text-white/50">
            {isEmpty
              ? "Keep at least one room somewhere in the house."
              : changed.length === 0
                ? "No changes yet."
                : `${changed.length} floor${changed.length === 1 ? "" : "s"} will be redrawn - about a minute each.`}
          </span>
          <button
            type="button"
            onClick={() => setDraft(null)}
            className="h-10 px-4 text-[13px] font-medium text-white/60 hover:text-white cursor-pointer transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={changed.length === 0 || isEmpty}
            onClick={apply}
            className="h-10 px-6 rounded-full bg-[#C9A24D] text-black text-[13px] font-bold flex items-center gap-2 hover:bg-[#D4A34A] cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed transition-colors"
          >
            <RotateCcw className="size-4" />
            Apply &amp; redraw
          </button>
        </div>
      )}
    </div>
  );
}

function StepperButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="size-8 rounded-full border border-white/15 flex items-center justify-center text-white/70 hover:text-white hover:border-white/30 cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed transition-colors"
    >
      {children}
    </button>
  );
}
