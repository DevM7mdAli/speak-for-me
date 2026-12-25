import { homeMetadata } from '../components/document';
import { Landing } from '../components/landing';

export const metadata = homeMetadata('en');

export default function EnglishHome() {
  return <Landing language="en" />;
}
