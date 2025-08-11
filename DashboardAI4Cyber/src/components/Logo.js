import React from 'react';

const Logo = (props) => {
  return (
    <img
      alt="Logo"
      src="/static/logo.png"
      {...props}
      // onClick={event =>  window.location.href='/app/dashboard'}
    />
  );
};

export default Logo;
