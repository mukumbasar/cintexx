import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	base: "/cintexx/",
	plugins: [react(), tailwindcss()],
	worker: {
		format: "es",
	},
	optimizeDeps: {
		exclude: ["@huggingface/transformers"],
	},
});
