
import React from 'react';

const SparklesIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M12 3a6 6 0 0 0 9 9a9 9 0 1 1-9-9Z" />
    <path d="M18 10a1 1 0 1 0 2 0a1 1 0 1 0-2 0" />
    <path d="M8 14a1 1 0 1 0 2 0a1 1 0 1 0-2 0" />
    <path d="m22 2-1.5 1.5" />
    <path d="M2 22l1.5-1.5" />
  </svg>
);

export default SparklesIcon;
