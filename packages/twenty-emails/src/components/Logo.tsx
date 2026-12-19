import { type I18n } from '@lingui/core';
import { Img } from 'react-email';

const logoStyle = {
  marginBottom: '40px',
};

type LogoProps = {
  i18n: I18n;
};

export const Logo = ({ i18n }: LogoProps) => {
  return (
    <Img
      src="https://nexviro.art/images/branding/wilenny-creature-512.png"
      alt={i18n._('Wilenny logo')}
      width="40"
      height="40"
      style={logoStyle}
    />
  );
};
