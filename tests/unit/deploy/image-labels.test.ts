import { describe, expect, it } from 'vitest';
import { labelsFromConfig, previousTags } from '../../../deploy/build/image-labels.mjs';

const config = JSON.stringify({
  config: {
    Labels: {
      'org.kibotos.code-sha': 'aaaaaaa',
      'org.kibotos.content-hash': 'bbbbbbb',
      'org.kibotos.prev': 'ccccccc-ddddddd',
    },
  },
});

describe('previous image labels', () => {
  it('FR-276 previousTags rebuilds the latest-build tag and reads org.kibotos.prev', () => {
    const labels = labelsFromConfig(config);
    expect(previousTags(labels)).toEqual({ first: 'aaaaaaa-bbbbbbb', second: 'ccccccc-ddddddd' });
  });

  it('FR-276 previousTags is empty when latest-build has no kibotos labels', () => {
    expect(previousTags(labelsFromConfig('{"config":{}}'))).toEqual({ first: '', second: '' });
    expect(previousTags(labelsFromConfig('{"config":{"Labels":{"org.kibotos.prev":"latest-build"}}}'))).toEqual({
      first: '',
      second: '',
    });
  });
});
