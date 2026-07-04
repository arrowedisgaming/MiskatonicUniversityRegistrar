import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, searchForWorkspaceRoot } from 'vite';
import { readFileSync, realpathSync } from 'node:fs';

const pkg = JSON.parse(readFileSync('package.json', 'utf-8'));

// `node_modules` is a symlink into the shared node-modules-store (outside the
// project root) so Dropbox Selective Sync doesn't try to sync it. Vite's dev
// server refuses to serve files outside its `fs.allow` roots, which 403s the
// SvelteKit client runtime and leaves pages un-hydrated (buttons do nothing).
// Allow the symlink's real target so `@fs` requests for deps resolve.
function resolvedNodeModules(): string | null {
	try {
		return realpathSync('node_modules');
	} catch {
		return null;
	}
}

const nodeModulesRealPath = resolvedNodeModules();

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	define: {
		__APP_VERSION__: JSON.stringify(pkg.version)
	},
	server: {
		fs: {
			// Preserve Vite's default workspace root, then also permit the real
			// (dereferenced) node_modules path so symlinked deps can be served.
			allow: [
				searchForWorkspaceRoot(process.cwd()),
				...(nodeModulesRealPath ? [nodeModulesRealPath] : [])
			]
		}
	}
});
