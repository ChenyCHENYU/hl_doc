import { defineLoader } from "vitepress";
import { readAttributes } from "./pet-attributes-source.ts";

export declare const data: ReturnType<typeof readAttributes>;
export default defineLoader({ load: readAttributes });
