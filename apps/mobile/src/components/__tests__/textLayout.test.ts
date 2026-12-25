import { alignmentClass, leadingClass } from '../textLayout';

/**
 * Tajawal's Arabic marks fall outside the line box at Latin spacing, and the
 * platform cuts them off. Which spacing applies has to follow the text, not
 * the app language: an English screen shows Arabic phrases too.
 */
describe('leadingClass', () => {
  it('gives Arabic the room its marks need', () => {
    expect(leadingClass('أحتاج الممرض')).toBe('leading-[1.8]');
    expect(leadingClass('رمز PIN')).toBe('leading-[1.8]');
  });

  it('keeps Latin text and numbers compact', () => {
    expect(leadingClass('Call the nurse')).toBe('leading-[1.35]');
    expect(leadingClass([100, '%'])).toBe('leading-[1.35]');
    expect(leadingClass(undefined)).toBe('leading-[1.35]');
  });

  it('reads text split across several children', () => {
    expect(leadingClass(['PIN: ', 'رمز'])).toBe('leading-[1.8]');
  });
});

/**
 * React Native mirrors `text-left` in a right-to-left layout. Without it,
 * iOS aligned Arabic titles to the left of an otherwise mirrored screen.
 */
describe('alignmentClass', () => {
  it('pins text to the start of the line by default', () => {
    expect(alignmentClass()).toBe('text-left');
    expect(alignmentClass('flex-1 mt-2')).toBe('text-left');
  });

  it('leaves an explicit alignment alone', () => {
    expect(alignmentClass('mt-2 px-2 text-center')).toBe('');
    expect(alignmentClass('text-right')).toBe('');
  });
});
