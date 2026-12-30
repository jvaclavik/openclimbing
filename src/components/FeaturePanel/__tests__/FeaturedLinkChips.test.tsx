import React from 'react';
import { render, screen } from '@testing-library/react';
import { FeaturedLinkChips } from '../FeaturedLinkChips';

const mockTags = {
  website: 'https://official.cz',
  url: 'https://a.cz/crag',
  'url:2': 'https://b.cz',
};

jest.mock('../../utils/FeatureContext', () => ({
  useFeatureContext: () => ({
    feature: {
      tags: mockTags,
      schema: { featuredTags: Object.entries(mockTags) },
    },
  }),
}));
jest.mock('../helpers/climbingGoogleSearch', () => ({
  climbingGoogleSearch: () => null,
  isOpenClimbingSelfLink: () => false,
}));

describe('FeaturedLinkChips', () => {
  // used in both the feature panel and the crag dialog
  it('shows website and all urls', () => {
    render(<FeaturedLinkChips />);
    expect(
      screen.getAllByRole('link').map((link) => link.getAttribute('href')),
    ).toEqual(Object.values(mockTags));
  });
});
