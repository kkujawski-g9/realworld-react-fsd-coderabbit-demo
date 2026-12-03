import { describe, expect, it } from '@jest/globals';
import {
  getGlobalFeedLink,
  getHomeNavigation,
  getPersonalFeedLink,
  getTagFeedLink,
  parseHomeSearchParams,
  toHomeSearch,
} from './home.state';

describe('home.state', () => {
  describe('parseHomeSearchParams', () => {
    it('returns default pagination when search params are empty', () => {
      const result = parseHomeSearchParams(new URLSearchParams());

      expect(result).toEqual({
        limit: 10,
        offset: 0,
      });
    });

    it('parses valid pagination bounds and filter params', () => {
      expect(parseHomeSearchParams(new URLSearchParams('limit=1&offset=0'))).toEqual({
        limit: 1,
        offset: 0,
      });

      expect(parseHomeSearchParams(new URLSearchParams('limit=100&offset=20&feed=personal'))).toEqual({
        limit: 100,
        offset: 20,
        feed: 'personal',
      });
    });

    it.each(['limit=0', 'limit=-5', 'limit=101', 'limit=10.5', 'limit=abc', 'limit='])(
      'falls back to default limit for invalid param %s',
      (query) => {
        const result = parseHomeSearchParams(new URLSearchParams(query));

        expect(result.limit).toBe(10);
      },
    );

    it.each(['offset=-1', 'offset=1.5', 'offset=abc', `offset=${Number.MAX_SAFE_INTEGER + 1}`])(
      'falls back to default offset for invalid param %s',
      (query) => {
        const result = parseHomeSearchParams(new URLSearchParams(query));

        expect(result.offset).toBe(0);
      },
    );

    it('accepts max safe integer offset', () => {
      const result = parseHomeSearchParams(new URLSearchParams(`offset=${Number.MAX_SAFE_INTEGER}`));

      expect(result).toEqual({
        limit: 10,
        offset: Number.MAX_SAFE_INTEGER,
      });
    });

    it('trims valid tag and ignores blank tags or unsupported feed values', () => {
      expect(parseHomeSearchParams(new URLSearchParams('tag=%20react%20'))).toEqual({
        limit: 10,
        offset: 0,
        tag: 'react',
      });

      expect(parseHomeSearchParams(new URLSearchParams('tag=%20%20%20&feed=global'))).toEqual({
        limit: 10,
        offset: 0,
      });
    });

    it('prioritizes tag over personal feed when both are valid', () => {
      const result = parseHomeSearchParams(new URLSearchParams('feed=personal&tag=typescript'));

      expect(result).toEqual({
        limit: 10,
        offset: 0,
        tag: 'typescript',
      });
    });

    it('falls back to personal feed when tag is blank', () => {
      const result = parseHomeSearchParams(new URLSearchParams('feed=personal&tag=%20%20'));

      expect(result).toEqual({
        limit: 10,
        offset: 0,
        feed: 'personal',
      });
    });
  });

  describe('toHomeSearch', () => {
    it('serializes pagination and optional filters to query string', () => {
      expect(toHomeSearch({ limit: 10, offset: 0 })).toBe('?limit=10&offset=0');
      expect(toHomeSearch({ limit: 20, offset: 40, feed: 'personal' })).toBe('?limit=20&offset=40&feed=personal');
      expect(toHomeSearch({ limit: 10, offset: 20, tag: 'react' })).toBe('?limit=10&offset=20&tag=react');
    });
  });

  describe('getHomeNavigation', () => {
    it('marks global feed active by default', () => {
      expect(getHomeNavigation({ limit: 10, offset: 0 })).toEqual({
        isTagActive: false,
        isPersonalActive: false,
        isGlobalActive: true,
        tag: null,
      });
    });

    it('marks personal feed active when feed is personal and no tag is set', () => {
      expect(getHomeNavigation({ limit: 10, offset: 0, feed: 'personal' })).toEqual({
        isTagActive: false,
        isPersonalActive: true,
        isGlobalActive: false,
        tag: null,
      });
    });

    it('marks tag feed active even if feed is also set', () => {
      expect(getHomeNavigation({ limit: 10, offset: 0, feed: 'personal', tag: 'react' })).toEqual({
        isTagActive: true,
        isPersonalActive: false,
        isGlobalActive: false,
        tag: 'react',
      });
    });
  });

  describe('feed link builders', () => {
    it('resets offset to 0 and preserves limit when switching feeds', () => {
      const current = { limit: 25, offset: 50, feed: 'personal' as const, tag: 'react' };

      expect(getGlobalFeedLink(current)).toBe('?limit=25&offset=0');
      expect(getPersonalFeedLink(current)).toBe('?limit=25&offset=0&feed=personal');
      expect(getTagFeedLink(current, 'graphql')).toBe('?limit=25&offset=0&tag=graphql');
    });
  });
});
