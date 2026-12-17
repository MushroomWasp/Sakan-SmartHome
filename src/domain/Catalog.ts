import type {
  DeviceCategory,
  ISensorDevice,
  ISmartDevice,
  SensorKind,
} from './composite/IDeviceComponent';

export type Product = {
  name: string;
  photo: string;
  category: DeviceCategory;
  sensorKind?: SensorKind;
  watts?: number;
  keepPowered?: boolean;
};
export type Brand = { name: string; logo?: string };
export const products: Product[] = [
  { name: 'Air conditioner', category: 'Thermostat', photo: '/sakan/ac2.jpg' },
  {
    name: 'Refrigerator',
    category: 'Plug',
    watts: 150,
    keepPowered: true,
    photo: '/sakan/shop4.jpg',
  },
  { name: 'Table lamp', category: 'Light', photo: '/sakan/lamp3.jpg' },
  { name: 'Television', category: 'Plug', watts: 110, photo: '/sakan/tv4.jpg' },
  { name: 'Floor lamp', category: 'Light', photo: '/sakan/floor1.jpg' },
  { name: 'Mood light', category: 'Light', photo: '/sakan/lamp1.jpg' },
  { name: 'Bedside lamp', category: 'Light', photo: '/sakan/lamp2.jpg' },
  {
    name: 'Smart plug',
    category: 'Plug',
    watts: 250,
    photo: '/haven/SP-EUC01.png',
  },
  {
    name: 'Thermometer',
    category: 'Sensor',
    sensorKind: 'Temperature',
    photo: '/sakan/temperature.png',
  },
  {
    name: 'Smoke alarm',
    category: 'Sensor',
    sensorKind: 'Smoke',
    photo: '/haven/SMART-SMOKE10.png',
  },
  {
    name: 'Energy meter',
    category: 'Sensor',
    sensorKind: 'Power',
    photo: '/sakan/meter2.png',
  },
];
export const brands: Brand[] = [
  { name: 'Philips', logo: '/sakan/philips.svg' },
  { name: 'Xiaomi', logo: '/sakan/mi.svg' },
  { name: 'Samsung', logo: '/sakan/samsung.svg' },
];
export function productFor(device: ISmartDevice): Product {
  return (
    device.product ??
    products.find(
      (p) =>
        p.category === device.category &&
        (p.category !== 'Sensor' ||
          p.sensorKind === (device as ISensorDevice).getSensorKind()) &&
        (p.category !== 'Plug' || p.name === 'Smart plug'),
    )!
  );
}
