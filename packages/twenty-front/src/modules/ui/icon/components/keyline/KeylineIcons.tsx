// Keyline Icons (https://keylineicons.com) — MIT License.
// Stroke set: 24x24 grid, 2px stroke, round caps and joins.
// Generated from github.com/keyline-icons/keyline-icons (icons/stroke).
import { type SVGProps } from 'react';

export type KeylineIconProps = Omit<SVGProps<SVGSVGElement>, 'children'> & {
  size?: number;
};

const keylineSvgProps = (size: number) => ({
  'aria-hidden': true,
  focusable: false,
  fill: 'none',
  height: size,
  stroke: 'currentColor',
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  strokeWidth: 2,
  viewBox: '0 0 24 24',
  width: size,
});

export const KeylineSearchIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M17 10C17 13.866 13.866 17 10 17C6.13401 17 3 13.866 3 10C3 6.13401 6.13401 3 10 3C13.866 3 17 6.13401 17 10ZM15 15L21 21"/>
  </svg>
);

export const KeylinePlusIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M5 12H19M11.995 19.005V5.005"/>
  </svg>
);

export const KeylineSettingsIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M9.8826 3.31L9.6447 5.26C9.5876 5.73 9.3203 6.14 8.9222 6.37L8.7712 6.46C8.3732 6.7 7.8905 6.73 7.467 6.55L5.6993 5.78C5.0174 5.49 4.228 5.76 3.8579 6.41L3.1967 7.59C2.8267 8.24 2.9918 9.07 3.5819 9.53L5.1117 10.71C5.4781 11 5.6935 11.44 5.6935 11.91V12.09C5.6935 12.56 5.4781 13 5.1117 13.29L3.5819 14.47C2.9918 14.93 2.8267 15.76 3.1967 16.41L3.8579 17.59C4.228 18.24 5.0174 18.51 5.6993 18.22L7.467 17.45C7.8905 17.27 8.3732 17.3 8.7712 17.54L8.9222 17.63C9.3203 17.86 9.5876 18.27 9.6447 18.74L9.8826 20.69C9.9744 21.44 10.5987 22 11.3388 22H12.6612C13.4013 22 14.0256 21.44 14.1173 20.69L14.3554 18.74C14.4124 18.27 14.6798 17.86 15.0778 17.63L15.2287 17.54C15.6268 17.3 16.1095 17.27 16.5329 17.45L18.3007 18.22C18.9826 18.51 19.772 18.24 20.1421 17.59L20.8033 16.41C21.1733 15.76 21.0082 14.93 20.4181 14.47L18.8883 13.29C18.5219 13 18.3066 12.56 18.3066 12.09V11.91C18.3066 11.44 18.5219 11 18.8883 10.71L20.4181 9.53C21.0082 9.07 21.1733 8.24 20.8033 7.59L20.1421 6.41C19.772 5.76 18.9826 5.49 18.3007 5.78L16.5329 6.55C16.1095 6.73 15.6268 6.7 15.2287 6.46L15.0778 6.37C14.6798 6.14 14.4124 5.73 14.3554 5.26L14.1173 3.31C14.0256 2.56 13.4013 2 12.6612 2H11.3388C10.5987 2 9.9744 2.56 9.8826 3.31ZM12 9.5C13.3807 9.5 14.5 10.6193 14.5 12C14.5 13.3807 13.3807 14.5 12 14.5C10.6193 14.5 9.5 13.3807 9.5 12C9.5 10.6193 10.6193 9.5 12 9.5Z"/>
  </svg>
);

export const KeylineSlidersIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M3 5L12 5M21 5L16 5M16 3L16 7M3 12L10 12M21 12L14 12M10 10L10 14M3 19L10 19M21 19L14 19M14 17L14 21" fill="none"/>
  </svg>
);

export const KeylineStarIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M11.5349 2.3165C11.6102 2.1255 11.7947 2 12 2C12.2053 2 12.3898 2.1255 12.4651 2.3165L14.8592 8.3875C14.9289 8.5643 15.0929 8.6863 15.2822 8.7023L21.5421 9.2315C21.801 9.2534 22 9.4699 22 9.7298C22 9.8712 21.9401 10.006 21.8352 10.1008L17.0274 14.4444C16.9225 14.5392 16.8626 14.674 16.8626 14.8154C16.8626 14.8525 16.8667 14.8895 16.8749 14.9257L18.3368 21.3897C18.345 21.4259 18.3491 21.4629 18.3491 21.5C18.3491 21.7761 18.1253 22 17.8491 22C17.7531 22 17.6591 21.9723 17.5784 21.9203L12.2708 18.5012C12.19 18.4492 12.096 18.4215 12 18.4215C11.904 18.4215 11.81 18.4492 11.7292 18.5012L6.4216 21.9203C6.3409 21.9723 6.2469 22 6.1509 22C5.8747 22 5.6509 21.7761 5.6509 21.5C5.6509 21.4629 5.655 21.4259 5.6632 21.3897L7.1251 14.9257C7.1333 14.8895 7.1374 14.8525 7.1374 14.8154C7.1374 14.674 7.0775 14.5392 6.9726 14.4444L2.1648 10.1008C2.0599 10.006 2 9.8712 2 9.7298C2 9.4699 2.199 9.2534 2.4579 9.2315L8.7178 8.7023C8.9071 8.6863 9.0711 8.5643 9.1408 8.3875L11.5349 2.3165Z" fill="none"/>
  </svg>
);

export const KeylineXIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M7 7L17 17M17 7L7 17"/>
  </svg>
);

export const KeylineChevronDownIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M6 9L12 15L18 9"/>
  </svg>
);

export const KeylineChevronRightIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M9 6L15 12L9 18"/>
  </svg>
);

export const KeylineChevronLeftIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M15 6L9 12L15 18"/>
  </svg>
);

export const KeylineCheckIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M5 12L9.66667 17L19 7"/>
  </svg>
);

export const KeylineFilterIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M3.2903 4.7025C2.6666 4.0707 3.1142 3 4.002 3L19.998 3C20.8858 3 21.3334 4.0707 20.7097 4.7025L14.2883 11.2079C14.1036 11.3951 14 11.6474 14 11.9104L14 18.4997C14 18.8146 13.8516 19.1112 13.5996 19.3L11.5996 20.7985C10.9403 21.2925 10 20.822 10 19.9982L10 11.9104C10 11.6474 9.8964 11.3951 9.7117 11.2079L3.2903 4.7025C2.6666 4.0707 3.1142 3 4.002 3Z" fill="none"/>
  </svg>
);

export const KeylineBinIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M10 2H14M4 7H20M6 7H18V19C18 20.6569 16.6569 22 15 22H9C7.34315 22 6 20.6569 6 19V7Z"/>
  </svg>
);

export const KeylineBookmarkIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M4 5C4 3.3431 5.3431 2 7 2L17 2C18.6569 2 20 3.3431 20 5L20 20.9983C20 21.7895 19.1248 22.2673 18.4592 21.8395L12.8111 18.8514C12.317 18.5338 11.683 18.5338 11.1889 18.8514L5.5408 21.8395C4.8752 22.2673 4 21.7895 4 20.9983Z"/>
  </svg>
);

export const KeylineFileTextIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M14 2H8C5.79086 2 4 3.79086 4 6V18C4 20.2091 5.79086 22 8 22H16C18.2091 22 20 20.2091 20 18V8L14 2ZM14 2V5C14 6.65685 15.3431 8 17 8H20M8 13H12M8 17H16"/>
  </svg>
);

export const KeylineCircleCheckIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2Z"/>
  <path d="M8 12L10.6667 15L16 9"/>
  </svg>
);

export const KeylineCircleQuestionIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2Z"/>
  <path d="M9.6 9.4C9.6 8.0745 10.6745 7 12 7C13.3255 7 14.4 8.0745 14.4 9.4C14.4 10.3689 13.8174 11.2427 12.9231 11.6154C12.3641 11.8483 12 12.3944 12 13"/>
  <path d="M13 17C13 17.5523 12.5523 18 12 18C11.4477 18 11 17.5523 11 17C11 16.4477 11.4477 16 12 16C12.5523 16 13 16.4477 13 17Z" fill="currentColor" stroke="none"/>
  </svg>
);

export const KeylineInfoIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2Z"/>
  <path d="M12 12V16"/>
  <path d="M13 8C13 8.5523 12.5523 9 12 9C11.4477 9 11 8.5523 11 8C11 7.4477 11.4477 7 12 7C12.5523 7 13 7.4477 13 8Z" fill="currentColor" stroke="none"/>
  </svg>
);

export const KeylineCircleXIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2Z"/>
  <path d="M9 9L15 15M15 9L9 15"/>
  </svg>
);

export const KeylineTriangleAlertIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M14.4051 4.39215C13.3181 2.53595 10.6819 2.53595 9.5949 4.39215L2.40063 16.6777C1.28536 18.5822 2.63072 21 4.80572 21H19.1943C21.3693 21 22.7146 18.5822 21.5994 16.6777L14.4051 4.39215Z"/>
  <path d="M12 9V13"/>
  <path d="M13 17C13 17.5523 12.5523 18 12 18C11.4477 18 11 17.5523 11 17C11 16.4477 11.4477 16 12 16C12.5523 16 13 16.4477 13 17Z" fill="currentColor" stroke="none"/>
  </svg>
);

export const KeylineListSortIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M6 10V3M3 6L6 3L9 6M6 14V21M3 18L6 21L9 18M13 6H21M13 12H21M13 18H21"/>
  </svg>
);

export const KeylineListCheckIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M2 4H22M2 11H22M2 18H6M10 18H14M18 18L20 20L22 16"/>
  </svg>
);

export const KeylinePackageIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M2.3084 7.0066L12 12M12 12L21.6916 7.0066M12 12L12 22M7 4.3017L17 9.4239M12.9075 2.2178L20.9075 6.2914C21.5779 6.6328 22 7.3214 22 8.0737L22 15.9263C22 16.6786 21.5779 17.3672 20.9075 17.7086L12.9075 21.7822C12.3373 22.0726 11.6627 22.0726 11.0925 21.7822L3.0925 17.7086C2.4221 17.3672 2 16.6786 2 15.9263L2 8.0737C2 7.3214 2.4221 6.6328 3.0925 6.2914L11.0925 2.2178C11.6627 1.9274 12.3373 1.9274 12.9075 2.2178Z"/>
  </svg>
);

export const KeylineShapesIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M3 3L10 10M10 3L3 10M17.5 3L21 10H14L17.5 3ZM10 17.5C10 19.433 8.433 21 6.5 21C4.567 21 3 19.433 3 17.5C3 15.567 4.567 14 6.5 14C8.433 14 10 15.567 10 17.5ZM16 14H19C20.1046 14 21 14.8954 21 16V19C21 20.1046 20.1046 21 19 21H16C14.8954 21 14 20.1046 14 19V16C14 14.8954 14.8954 14 16 14Z"/>
  </svg>
);

export const KeylineTagIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M2 5C2 3.343146 3.343146 2 5 2L11.171573 2C11.702006 2 12.210714 2.210714 12.585786 2.585786L21.414213 11.414213C22.195262 12.195262 22.195262 13.461592 21.414213 14.24264L14.24264 21.414213C13.461592 22.195262 12.195262 22.195262 11.414213 21.414213L2.585786 12.585786C2.210714 12.210714 2 11.702006 2 11.171573Z"/>
  <path d="M9.5 8C9.5 8.8284 8.8284 9.5 8 9.5C7.1716 9.5 6.5 8.8284 6.5 8C6.5 7.1716 7.1716 6.5 8 6.5C8.8284 6.5 9.5 7.1716 9.5 8Z" fill="currentColor" stroke="none"/>
  </svg>
);

export const KeylineGlobeIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12ZM2 12H22M12 2C14.6667 5 16 8.5 16 12C16 15.5 14.6667 19 12 22C9.33333 19 8 15.5 8 12C8 8.5 9.33333 5 12 2Z"/>
  </svg>
);

export const KeylineCodeIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M8 5L2 12L8 19M16 5L22 12L16 19"/>
  </svg>
);

export const KeylineServerIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M6 2L18 2C19.1046 2 20 2.8954 20 4L20 8C20 9.1046 19.1046 10 18 10L6 10C4.8954 10 4 9.1046 4 8L4 4C4 2.8954 4.8954 2 6 2ZM6 14L18 14C19.1046 14 20 14.8954 20 16L20 20C20 21.1046 19.1046 22 18 22L6 22C4.8954 22 4 21.1046 4 20L4 16C4 14.8954 4.8954 14 6 14Z" fill="none"/>
  <path d="M9 6C9 6.5523 8.5523 7 8 7C7.4477 7 7 6.5523 7 6C7 5.4477 7.4477 5 8 5C8.5523 5 9 5.4477 9 6ZM13 6C13 6.5523 12.5523 7 12 7C11.4477 7 11 6.5523 11 6C11 5.4477 11.4477 5 12 5C12.5523 5 13 5.4477 13 6ZM9 18C9 18.5523 8.5523 19 8 19C7.4477 19 7 18.5523 7 18C7 17.4477 7.4477 17 8 17C8.5523 17 9 17.4477 9 18ZM13 18C13 18.5523 12.5523 19 12 19C11.4477 19 11 18.5523 11 18C11 17.4477 11.4477 17 12 17C12.5523 17 13 17.4477 13 18Z" fill="currentColor" stroke="none"/>
  </svg>
);

export const KeylineDatabaseIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M20 4C20 5.1046 16.4184 6 12 6C7.5816 6 4 5.1046 4 4C4 2.8954 7.5816 2 12 2C16.4184 2 20 2.8954 20 4ZM4 4L4 20C4 21.1046 7.5816 22 12 22C16.4184 22 20 21.1046 20 20L20 4M4 12C4 13.1046 7.5816 14 12 14C16.4184 14 20 13.1046 20 12"/>
  </svg>
);

export const KeylineBarChartIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M4 9V22M12 2V22M20 16V22"/>
  </svg>
);

export const KeylineImageIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M6 3L18 3C19.6569 3 21 4.3431 21 6L21 18C21 19.6569 19.6569 21 18 21L6 21C4.3431 21 3 19.6569 3 18L3 6C3 4.3431 4.3431 3 6 3ZM3 18L7.9393 13.0607C8.5251 12.4749 9.4749 12.4749 10.0607 13.0607L12.0801 15.0801C12.6079 15.6079 13.4436 15.6673 14.0408 15.2194L15.9592 13.7806C16.5564 13.3327 17.3921 13.3921 17.9199 13.9199L21 17"/>
  <path d="M9.5 7.5C9.5 8.3284 8.8284 9 8 9C7.1716 9 6.5 8.3284 6.5 7.5C6.5 6.6716 7.1716 6 8 6C8.8284 6 9.5 6.6716 9.5 7.5Z" fill="currentColor" stroke="none"/>
  </svg>
);

export const KeylineUsersIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M8 13H10C13.3137 13 16 15.6863 16 19V20C16 20.5523 15.5523 21 15 21H3C2.44772 21 2 20.5523 2 20V19C2 15.6863 4.68629 13 8 13ZM9 3C10.6569 3 12 4.34315 12 6C12 7.65685 10.6569 9 9 9C7.34315 9 6 7.65685 6 6C6 4.34315 7.34315 3 9 3ZM16 3C17.6569 3 19 4.34315 19 6C19 7.65685 17.6569 9 16 9M18.3333 13.4713C20.554 14.409 22 16.589 22 19V20C22 20.5523 21.5523 21 21 21"/>
  </svg>
);

export const KeylineUserIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M11 13H13C16.3137 13 19 15.6863 19 19V20C19 20.5523 18.5523 21 18 21H6C5.44772 21 5 20.5523 5 20V19C5 15.6863 7.68629 13 11 13ZM12 3C13.6569 3 15 4.34315 15 6C15 7.65685 13.6569 9 12 9C10.3431 9 9 7.65685 9 6C9 4.34315 10.3431 3 12 3Z"/>
  </svg>
);

export const KeylineMailIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M5 4H19C20.6569 4 22 5.34315 22 7V17C22 18.6569 20.6569 20 19 20H5C3.34315 20 2 18.6569 2 17V7C2 5.34315 3.34315 4 5 4ZM2 7L11.2929 11C11.7154 11.2817 12.2846 11.2817 12.7071 11L22 7"/>
  </svg>
);

export const KeylineHandbagIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M8 7C8 4.790861 9.790861 3 12 3C14.209139 3 16 4.790861 16 7M7 7L17 7C18.656854 7 20 8.343146 20 10L20 18C20 19.656854 18.656854 21 17 21L7 21C5.343146 21 4 19.656854 4 18L4 10C4 8.343146 5.343146 7 7 7Z"/>
  </svg>
);

export const KeylineCreditCardIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M2 9H22M2 7C2 5.3431 3.3431 4 5 4H19C20.6569 4 22 5.3431 22 7V17C22 18.6569 20.6569 20 19 20H5C3.3431 20 2 18.6569 2 17V7Z"/>
  </svg>
);

export const KeylineRouteIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M9 18C9 19.6569 7.6569 21 6 21C4.3431 21 3 19.6569 3 18C3 16.3431 4.3431 15 6 15C7.6569 15 9 16.3431 9 18ZM9 18H14C16.2091 18 18 16.2091 18 14V3M15 6L18 3L21 6"/>
  </svg>
);

export const KeylineGitBranchIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M6 21V9C6.16667 12 8.2 18 15 18M6 9C7.65685 9 9 7.65685 9 6C9 4.34315 7.65685 3 6 3C4.34315 3 3 4.34315 3 6C3 7.65685 4.34315 9 6 9ZM18 21C19.6569 21 21 19.6569 21 18C21 16.3431 19.6569 15 18 15C16.3431 15 15 16.3431 15 18C15 19.6569 16.3431 21 18 21Z"/>
  </svg>
);

export const KeylineRefreshCwIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M3.2117 13.9407C3.071 13.3034 3 12.6527 3 12C3 7.0294 7.0294 3 12 3C14.4831 3 16.8559 4.0259 18.5568 5.8349M19.7143 3L19.2707 6.105C19.2317 6.3784 18.9784 6.5683 18.705 6.5293L15.6 6.0857M20.7883 10.0593C20.929 10.6966 21 11.3473 21 12C21 16.9706 16.9706 21 12 21C9.5169 21 7.1441 19.9741 5.4432 18.1651M4.2857 21L4.7293 17.895C4.7683 17.6216 5.0216 17.4317 5.295 17.4707L8.4 17.9143"/>
  </svg>
);

export const KeylineLockIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M7.5 10V6.5C7.5 4.01472 9.51472 2 12 2C14.4853 2 16.5 4.01472 16.5 6.5V10M4 13V19C4 20.6569 5.34315 22 7 22H17C18.6569 22 20 20.6569 20 19V13C20 11.3431 18.6569 10 17 10H7C5.34315 10 4 11.3431 4 13Z"/>
  <path d="M13.5 16C13.5 16.8284 12.8284 17.5 12 17.5C11.1716 17.5 10.5 16.8284 10.5 16C10.5 15.1716 11.1716 14.5 12 14.5C12.8284 14.5 13.5 15.1716 13.5 16Z" fill="currentColor" stroke="none"/>
  </svg>
);

export const KeylineSquareArrowUpRightIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M6 3H18C19.6569 3 21 4.34315 21 6V18C21 19.6569 19.6569 21 18 21H6C4.34315 21 3 19.6569 3 18V6C3 4.34315 4.34315 3 6 3Z"/>
  <path d="M9 9H14.4994C14.7756 9 15 9.22386 15 9.5V15M9 15L14.5 9.5"/>
  </svg>
);

export const KeylineMessageIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M4.5686 16.353 C2.915 14.8839 2 12.9769 2 11 C2 6.5817 6.4772 3 12 3 C17.5228 3 22 6.5817 22 11 C22 15.4183 17.5228 19 12 19 C11.1845 19 10.3721 18.9202 9.5808 18.7624 L5 21 L4.5686 16.353 Z" fill="none"/>
  </svg>
);

export const KeylineDownloadIcon = ({ size = 16, ...props }: KeylineIconProps) => (
  <svg {...keylineSvgProps(size)} {...props}>
    <path d="M12 3V14M8 10L12 14L16 10M4 18V19C4 20.1046 4.89543 21 6 21H18C19.1046 21 20 20.1046 20 19V18"/>
  </svg>
);
