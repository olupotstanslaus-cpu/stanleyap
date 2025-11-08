
import React from 'react';

const MicrophoneIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zm0 12a5 5 0 0 1-5-5V5a5 5 0 0 1 10 0v6a5 5 0 0 1-5 5z" />
    <path d="M19 11h-1.5a.5.5 0 0 1 0-1H19a7 7 0 0 1-14 0h-1.5a.5.5 0 0 1 0 1H5a7 7 0 0 1 14 0z" />
    <path d="M12 18.5a1.5 1.5 0 0 1-1.5-1.5v-3a1.5 1.5 0 0 1 3 0v3a1.5 1.5 0 0 1-1.5 1.5z" />
  </svg>
);

export default MicrophoneIcon;
