import * as React from "react";
import {
  ColorPicker as AriaColorPicker,
  ColorArea as AriaColorArea,
  ColorSlider as AriaColorSlider,
  ColorField as AriaColorField,
  ColorSwatch as AriaColorSwatch,
  SliderTrack,
  ColorThumb,
  Input,
  Label,
} from "react-aria-components";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import { cn } from "@/lib/utils";
import { Button } from "./button";

const ColorPicker = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof AriaColorPicker>
>(({ className, colorSpace = "hsb", ...props }, ref) => {
  return (
    <AriaColorPicker
      ref={ref}
      colorSpace={colorSpace}
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  );
});
ColorPicker.displayName = "ColorPicker";

const ColorPickerTrigger = PopoverTrigger;

const ColorPickerContent = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof PopoverContent>
>(({ className, ...props }, ref) => {
  return (
    <PopoverContent
      ref={ref}
      className={cn("w-auto p-4", className)}
      {...props}
    />
  );
});
ColorPickerContent.displayName = "ColorPickerContent";

const ColorPickerArea = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof AriaColorArea>
>(({ className, ...props }, ref) => {
  return (
    <AriaColorArea
      ref={ref}
      colorSpace="hsb"
      xChannel="saturation"
      yChannel="brightness"
      className={cn(
        "relative h-48 w-full rounded-md",
        className
      )}
      {...props}
    >
      <ColorThumb className="z-10 h-5 w-5 rounded-full border-2 border-white shadow-md" />
    </AriaColorArea>
  );
});
ColorPickerArea.displayName = "ColorPickerArea";

const ColorPickerHueSlider = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof AriaColorSlider> & { channel: "hue" }
>(({ className, ...props }, ref) => {
  return (
    <AriaColorSlider
      ref={ref}
      colorSpace="hsb"
      channel="hue"
      className={cn("flex h-6 w-full items-center", className)}
      {...props}
    >
      <SliderTrack className="relative h-6 w-full rounded-md">
        <ColorThumb className="top-1/2 h-6 w-3 -translate-y-1/2 rounded-sm border-2 border-white shadow-md" />
      </SliderTrack>
    </AriaColorSlider>
  );
});
ColorPickerHueSlider.displayName = "ColorPickerHueSlider";

const ColorPickerAlphaSlider = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof AriaColorSlider> & { channel: "alpha" }
>(({ className, ...props }, ref) => {
  return (
    <AriaColorSlider
      ref={ref}
      colorSpace="hsb"
      channel="alpha"
      className={cn("flex h-6 w-full items-center", className)}
      {...props}
    >
      <SliderTrack className="relative h-6 w-full rounded-md">
        <ColorThumb className="top-1/2 h-6 w-3 -translate-y-1/2 rounded-sm border-2 border-white shadow-md" />
      </SliderTrack>
    </AriaColorSlider>
  );
});
ColorPickerAlphaSlider.displayName = "ColorPickerAlphaSlider";

const ColorPickerSwatch = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<typeof AriaColorSwatch> & { className?: string }
>(({ className, ...props }, ref) => {
  return (
    <AriaColorSwatch
      ref={ref}
      className={cn(
        "h-10 w-10 rounded-md border-2 border-gray-300 cursor-pointer",
        className
      )}
      {...props}
    />
  );
});
ColorPickerSwatch.displayName = "ColorPickerSwatch";

const ColorPickerInput = React.forwardRef<
  HTMLInputElement,
  React.ComponentPropsWithoutRef<typeof AriaColorField> & { className?: string }
>(({ className, ...props }, ref) => {
  return (
    <AriaColorField
      className={cn("flex flex-1", className)}
      {...props}
    >
      <Input
        ref={ref}
        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
      />
    </AriaColorField>
  );
});
ColorPickerInput.displayName = "ColorPickerInput";

interface ColorPickerFormatSelectProps {
  value?: string;
  onValueChange?: (value: string) => void;
  className?: string;
}

const ColorPickerFormatSelect = React.forwardRef<
  HTMLButtonElement,
  ColorPickerFormatSelectProps
>(({ className, ...props }, ref) => {
  return (
    <Select {...props}>
      <SelectTrigger ref={ref} className={cn("w-24", className)}>
        <SelectValue placeholder="Format" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="hex">HEX</SelectItem>
        <SelectItem value="rgb">RGB</SelectItem>
        <SelectItem value="hsl">HSL</SelectItem>
      </SelectContent>
    </Select>
  );
});
ColorPickerFormatSelect.displayName = "ColorPickerFormatSelect";

interface ColorPickerEyeDropperProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  onColorChange?: (color: string) => void;
}

// EyeDropper component that integrates with the ColorPicker
const ColorPickerEyeDropper = React.forwardRef<
  HTMLButtonElement,
  ColorPickerEyeDropperProps
>(({ className, onClick, onColorChange, ...props }, ref) => {
  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!('EyeDropper' in window)) {
      console.log("EyeDropper API not supported");
      return;
    }

    try {
      const eyeDropper = new (window as any).EyeDropper();
      const result = await eyeDropper.open();
      
      // Update the color picker with the selected color
      if (result?.sRGBHex && onColorChange) {
        onColorChange(result.sRGBHex);
      }
      
      if (onClick) {
        onClick(e);
      }
    } catch (err) {
      // User cancelled or error occurred - silently handle
      if ((err as Error).name !== 'AbortError') {
        console.log("Eye dropper cancelled or not supported");
      }
    }
  };

  // Don't render if EyeDropper API is not supported
  if (!('EyeDropper' in window)) {
    return null;
  }

  return (
    <Button
      ref={ref}
      type="button"
      onClick={handleClick}
      variant="outline"
      size="icon"
      className={cn(
        "h-10 w-10",
        className
      )}
      {...props}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m2 22 1-1h3l9-9" />
        <path d="M3 21v-3l9-9" />
        <path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l-4-4-4 4-5 5" />
        <path d="m20 2 2 2" />
      </svg>
    </Button>
  );
});
ColorPickerEyeDropper.displayName = "ColorPickerEyeDropper";

export {
  ColorPicker,
  ColorPickerArea,
  ColorPickerHueSlider,
  ColorPickerAlphaSlider,
  ColorPickerSwatch,
  ColorPickerInput,
  ColorPickerFormatSelect,
  ColorPickerEyeDropper,
  ColorPickerTrigger,
  ColorPickerContent,
};

