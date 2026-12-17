// Run with node_modules/.bin/tsx src/scenarios/catalogChecks.ts
import { SmartHomeFacade } from '../domain/SmartHomeFacade';
import { productFor } from '../domain/Catalog';

function check(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}
const hub = SmartHomeFacade.getInstance();
for (const home of hub.getHouseholds()) {
  hub.switchHousehold(home.id);
  const owner = hub.getActiveUser();
  for (const role of ['Member', 'Guest'] as const) {
    hub.updateUserRole(owner.id, role);
    check(owner.role === 'Owner', 'Cannot demote the last owner');
  }
  const successor = home.users[1];
  hub.updateUserRole(successor.id, 'Owner');
  hub.updateUserRole(owner.id, 'Member');
  check(
    owner.role === 'Member' && successor.role === 'Owner',
    'Ownership transfer failed',
  );
  hub.switchActiveUser(successor.id);
  hub.updateUserRole(successor.id, 'Guest');
  check(successor.role === 'Owner', 'A successor must also be protected');
}
hub.switchHousehold('home-1');
const floor = hub.createFloor('Upstairs');
check(floor, 'Cannot create floor');
const room = hub.createRoom(floor.getId(), 'Office');
check(room, 'Cannot create room');
const brand = hub.addBrand('Studio');
check(brand && !hub.addBrand(' studio '), 'Brand uniqueness failed');
for (const base of hub.getDeviceTypes().slice()) {
  const product = hub.addDeviceType('Custom ' + base.name, base);
  check(product, 'Cannot create type');
  const d = hub.registerDevice({
    roomId: room.getId(),
    name: product.name,
    brand: brand.name,
    category: product.category,
    product,
    sensorKind: product.sensorKind,
  });
  check(
    d.brand === brand.name &&
      productFor(d) === product &&
      room.getDevices().includes(d),
    'Device details lost',
  );
}
for (const scene of ['scene-goodnight', 'scene-away']) {
  hub.activateScene(scene);
  check(
    hub.findDeviceById('dev-fridge')?.isOn(),
    'Scene turned off the refrigerator',
  );
}
hub.switchEnergyPolicy('Away');
check(
  hub.findDeviceById('dev-fridge')?.isOn(),
  'Away policy turned off the refrigerator',
);
console.log('Ownership, catalog, places and refrigerator checks passed.');
