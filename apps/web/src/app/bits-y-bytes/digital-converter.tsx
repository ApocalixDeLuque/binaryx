"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  bitsPerUnit,
  calculateDigitalUnits,
  speedUnits,
  type SpeedUnit,
  type StorageUnit,
} from "@/lib/digital-units";

const storageOptions = Object.keys(bitsPerUnit) as StorageUnit[];
const speedOptions = Object.keys(speedUnits) as SpeedUnit[];
const examples = [
  ["8", "b", "B"],
  ["1", "kB", "KiB"],
  ["1", "GB", "MB"],
  ["1", "TB", "GiB"],
] as const;

function UnitSelect<Unit extends string>({
  id,
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  options: readonly Unit[];
  value: Unit;
  onChange: (unit: Unit) => void;
  disabled: boolean;
}) {
  return (
    <div className="min-w-0">
      <Label className="mb-2" htmlFor={id}>
        {label}
      </Label>
      <Select
        disabled={disabled}
        value={value}
        onValueChange={(next) => {
          const unit = options.find((option) => option === next);
          if (unit) onChange(unit);
        }}
      >
        <SelectTrigger id={id} className="w-full font-mono">
          <SelectValue>{value}</SelectValue>
        </SelectTrigger>
        <SelectContent collisionPadding={8}>
          {options.map((unit) => (
            <SelectItem key={unit} value={unit}>
              {unit}
              {unit === "b" ? " (bit)" : unit === "B" ? " (byte)" : ""}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

const outputClass =
  "mt-1 block font-mono text-2xl font-medium tracking-tight text-signal wrap-anywhere select-all";

export function DigitalConverter() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [size, setSize] = useState("1");
  const [from, setFrom] = useState<StorageUnit>("GB");
  const [to, setTo] = useState<StorageUnit>("MB");
  const [speed, setSpeed] = useState("100");
  const [speedUnit, setSpeedUnit] = useState<SpeedUnit>("Mbps");
  const { result, time, megabytesPerSecond, sizeError, speedError } = calculateDigitalUnits(
    size,
    from,
    to,
    speed,
    speedUnit,
  );

  return (
    <div className="grid rounded-xl border bg-card text-sm @min-[55rem]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <section className="min-w-0 p-4 sm:p-5" aria-labelledby="archivo">
        <h2 className="bx-section-title" id="archivo">
          Tamaño del archivo
        </h2>
        <div className="mt-4 grid grid-cols-1 @min-[16rem]:grid-cols-2 items-end gap-3 @min-[28rem]:grid-cols-[minmax(0,1fr)_7rem_7rem]">
          <div className="col-span-full min-w-0 @min-[28rem]:col-auto">
            <Label htmlFor="cantidad" className="mb-2">
              Cantidad
            </Label>
            <Input
              id="cantidad"
              className="font-mono"
              inputMode="decimal"
              autoComplete="off"
              readOnly={!ready}
              value={size}
              onChange={(event) => setSize(event.target.value)}
              aria-invalid={Boolean(sizeError)}
              aria-describedby={sizeError ? "cantidad-error" : "decimales"}
            />
          </div>
          <UnitSelect
            id="origen"
            label="Origen"
            options={storageOptions}
            value={from}
            onChange={setFrom}
            disabled={!ready}
          />
          <UnitSelect
            id="destino"
            label="Destino"
            options={storageOptions}
            value={to}
            onChange={setTo}
            disabled={!ready}
          />
        </div>
        {sizeError && (
          <p className="mt-2 text-destructive" id="cantidad-error" role="alert">
            {sizeError}
          </p>
        )}
        <p className="mt-2 text-muted-foreground" id="decimales">
          Usa punto o coma decimal, sin separar los miles.
        </p>
        <div className="mt-4 border-t pt-3">
          <span id="resultado" className="text-muted-foreground">
            Resultado exacto
          </span>
          <output
            aria-labelledby="resultado"
            htmlFor="cantidad origen destino"
            className={outputClass}
          >
            {result === null ? "—" : `${result} ${to}`}
          </output>
        </div>
        <div
          className="mt-3 flex flex-wrap items-center gap-1 [@media(scripting:none)]:hidden"
          role="group"
          aria-label="Ejemplos de conversión"
        >
          <span className="mr-1 text-muted-foreground">Prueba</span>
          {examples.map(([amount, source, target]) => (
            <Button
              key={source}
              type="button"
              variant="ghost"
              className="px-2 underline decoration-input underline-offset-4 hover:decoration-current"
              disabled={!ready}
              onClick={() => {
                setSize(amount);
                setFrom(source);
                setTo(target);
              }}
            >
              {amount} {source} a {target}
            </Button>
          ))}
        </div>
      </section>
      <section
        aria-labelledby="descarga"
        className="min-w-0 border-t p-4 sm:p-5 @min-[55rem]:border-t-0 @min-[55rem]:border-l"
      >
        <h2 className="bx-section-title" id="descarga">
          Tiempo de descarga
        </h2>
        <div className="mt-4 grid grid-cols-1 @min-[17rem]:grid-cols-[minmax(0,1fr)_7rem] items-end gap-3">
          <div className="min-w-0">
            <Label htmlFor="velocidad" className="mb-2">
              Velocidad
            </Label>
            <Input
              id="velocidad"
              className="font-mono"
              inputMode="decimal"
              autoComplete="off"
              readOnly={!ready}
              value={speed}
              onChange={(event) => setSpeed(event.target.value)}
              aria-invalid={Boolean(speedError)}
              aria-describedby={speedError ? "velocidad-error" : "decimales"}
            />
          </div>
          <UnitSelect
            id="unidad"
            label="Unidad"
            options={speedOptions}
            value={speedUnit}
            onChange={setSpeedUnit}
            disabled={!ready}
          />
        </div>
        {speedError && (
          <p className="mt-2 text-destructive" id="velocidad-error" role="alert">
            {speedError}
          </p>
        )}
        <p className="mt-2 text-muted-foreground wrap-anywhere">
          {megabytesPerSecond === null
            ? "Indica la velocidad de tu conexión."
            : `Equivale a ${megabytesPerSecond} MB/s.`}
        </p>
        <div className="mt-4 border-t pt-3">
          <span id="estimacion" className="text-muted-foreground">
            Tiempo teórico
          </span>
          <output
            aria-labelledby="estimacion"
            htmlFor="cantidad origen velocidad unidad"
            className={outputClass}
          >
            {time ? time.text : "—"}
            {time?.rounded && (
              <span className="mt-1 block font-sans text-sm font-normal tracking-normal text-muted-foreground">
                Redondeado al milisegundo.
              </span>
            )}
          </output>
        </div>
        <p className="mt-3 leading-relaxed text-muted-foreground">
          El cálculo supone una velocidad constante. El tráfico de la red, el servidor y los datos
          de control pueden alargar la descarga.
        </p>
      </section>
    </div>
  );
}
