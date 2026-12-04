import { loadFont as fraunces } from "@remotion/google-fonts/Fraunces";
import { loadFont as figtree } from "@remotion/google-fonts/Figtree";
import { loadFont as dmMono } from "@remotion/google-fonts/DMMono";
import { loadFont as beng } from "@remotion/google-fonts/NotoSansBengali";
import { loadFont as deva } from "@remotion/google-fonts/NotoSansDevanagari";

// Blocks Remotion frame rendering until every Latin, Tabular Mono, Bengali, and Devanagari face is loaded.
fraunces("normal", { weights: ["600", "700"], subsets: ["latin"] });
figtree("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin"] });
dmMono("normal", { weights: ["400", "500"], subsets: ["latin"] });
beng("normal", { weights: ["400", "600", "700"], subsets: ["bengali", "latin"] });
deva("normal", { weights: ["500", "700"], subsets: ["devanagari", "latin"] });
