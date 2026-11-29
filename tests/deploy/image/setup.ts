import { existsSync } from 'node:fs';
import type { TestProject } from 'vitest/node';
import { docker } from './docker';

declare module 'vitest' {
  export interface ProvidedContext {
    image: string;
  }
}

// Uses IMAGE when CI built it already (STP 7.1 `image`). Otherwise builds the Dockerfile from the local build
// output with no push, and prints the build time and the image size.
export default function setup(project: TestProject) {
  let image = process.env.IMAGE;
  if (!image) {
    if (!existsSync('.next/BUILD_ID')) throw new Error('No build output. Run `npm run build` first.');
    image = 'kibotos-blog:test';
    const started = Date.now();
    docker(['buildx', 'build', '--load', '--tag', image, '.']);
    console.log(`image build: ${((Date.now() - started) / 1000).toFixed(1)} s`);
  }
  const bytes = Number(docker(['image', 'inspect', '--format', '{{.Size}}', image]));
  console.log(`image ${image}: ${(bytes / 1024 / 1024).toFixed(1)} MiB`);
  project.provide('image', image);
}
