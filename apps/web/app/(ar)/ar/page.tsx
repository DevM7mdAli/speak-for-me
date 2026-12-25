import { homeMetadata } from '../../components/document';
import { Landing } from '../../components/landing';

export const metadata = homeMetadata('ar');

export default function ArabicHome() {
  return <Landing language="ar" />;
}
