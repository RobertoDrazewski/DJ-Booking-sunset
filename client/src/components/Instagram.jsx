import Icon from './Icon.jsx';

export default function Instagram({ handle, name }) {
  return (
    <a className="ig" href={`https://www.instagram.com/${handle}/`} target="_blank" rel="noopener noreferrer" aria-label={`Instagram: ${name}`}>
      <Icon name="instagram" />@{handle}
    </a>
  );
}
