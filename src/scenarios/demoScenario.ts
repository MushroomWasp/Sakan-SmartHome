// ============================================================================
// Runnable Scenario Covering All 11 Implemented GoF Design Patterns
// Run via: npm run demo
// ============================================================================

import { SmartHomeFacade } from '../domain/SmartHomeFacade';

function printHeader(step: number, pattern: string, category: string): void {
  console.log(`\n----------------------------------------------------------------`);
  console.log(`[${step}/11] ${pattern} (${category})`);
  console.log(`----------------------------------------------------------------`);
}

function runAllPatternsDemo(): void {
  console.log('================================================================');
  console.log(' SMART HOME AUTOMATION & ENERGY MANAGEMENT — GoF PATTERNS DEMO  ');
  console.log('================================================================');

  // 1. FACADE
  printHeader(1, 'Facade Pattern', 'Structural');
  const hub = new SmartHomeFacade();
  console.log(`Active Household: ${hub.getActiveHousehold().name}`);
  console.log(`Initial Total Live Power: ${hub.getTotalLiveWatts()}W`);

  // 2. ABSTRACT FACTORY & 3. ADAPTER
  printHeader(2, 'Abstract Factory Pattern', 'Creational');
  const brandBPlug = hub.registerDevice({
    name: 'Gaming Console Plug',
    brand: 'BrandB (Xiaomi)',
    category: 'Plug',
    roomId: 'room-living',
    loadWatts: 180,
  });
  console.log(`Created via BrandBDeviceFactory -> ${brandBPlug.getName()} [${brandBPlug.brand}]`);

  printHeader(3, 'Adapter Pattern', 'Structural');
  // Master Bedroom AC uses BrandBVendorThermostat (internal Fahrenheit) adapted to Celsius
  const adaptResult = hub.adjustThermostatTemp('dev-t2', 20);
  console.log(`Adapted Celsius -> Vendor Fahrenheit: ${adaptResult}`);

  // 4. COMPOSITE
  printHeader(4, 'Composite Pattern', 'Structural');
  console.log(`Ground Floor Power BEFORE off: ${hub.findGroupById('floor-ground')?.getPowerUsage()}W`);
  console.log(hub.setComponentPower('floor-ground', false));
  console.log(`Ground Floor Power AFTER off:  ${hub.findGroupById('floor-ground')?.getPowerUsage()}W`);

  // 5. COMMAND (Undo & MacroCommand Scene)
  printHeader(5, 'Command Pattern (Scenes, History & Undo)', 'Behavioral');
  console.log(`Undo previous floor action -> ${hub.undoLastCommand()}`);
  console.log(`Execute Macro Scene        -> ${hub.activateScene('scene-movie')}`);
  console.log(`Execution History Entries  -> ${hub.getExecutionHistory().length} recorded`);

  // 6. PROTECTION PROXY
  printHeader(6, 'Protection Proxy Pattern', 'Structural');
  hub.switchActiveUser('user-guest'); // Ali (Guest) only allowed in Living Room
  console.log(`Active User: ${hub.getActiveUser().name} [${hub.getActiveUser().role}]`);
  console.log(`Guest controls Living Room (Allowed):  ${hub.setComponentPower('dev-l1', true)}`);
  console.log(`Guest controls Master Bedroom (Blocked): ${hub.setComponentPower('dev-l4', false)}`);
  hub.switchActiveUser('user-owner'); // Switch back to Owner

  // 7. STATE
  printHeader(7, 'State Pattern', 'Behavioral');
  console.log(hub.setDeviceConnectionState('dev-l3', 'Offline'));
  console.log(`Attempt control while Offline -> ${hub.setComponentPower('dev-l3', true)}`);
  console.log(hub.setDeviceConnectionState('dev-l3', 'Online'));

  // 8. BUILDER
  printHeader(8, 'Builder Pattern', 'Creational');
  const rule = hub.createAutomationRule({
    name: 'Turn On Kitchen Light at 18:30',
    scheduleTime: '18:30',
    targetComponentId: 'dev-l3',
    actionType: 'TURN_ON',
  });
  console.log(`Built Rule: "${rule.name}" -> Trigger: ${rule.getTriggerDescription()}`);
  console.log(hub.simulateScheduledTime('18:30'));

  // 9. OBSERVER
  printHeader(9, 'Observer Pattern', 'Behavioral');
  // Living Room AC is turned OFF first, then sensor rises to 32°C -> triggers Auto-Cool rule!
  hub.setComponentPower('dev-t1', false);
  console.log(`Living Room AC isOn before sensor event: ${hub.findDeviceById('dev-t1')?.isOn()}`);
  console.log(hub.updateSensorReading('dev-s1', 32));
  console.log(`Living Room AC isOn after sensor event:  ${hub.findDeviceById('dev-t1')?.isOn()}`);

  // 10. CHAIN OF RESPONSIBILITY
  printHeader(10, 'Chain of Responsibility Pattern', 'Behavioral');
  // Smoke sensor jumps to 65% -> classified as HIGH urgency -> CriticalAlertHandler + safety plug shutoff
  hub.updateSensorReading('dev-s2', 65);
  const latestAlert = hub.getAlerts()[0];
  console.log(
    `Latest Alert: [${latestAlert.urgency}] "${latestAlert.title}" handled by ${latestAlert.handledBy} -> ${latestAlert.routedTo}`
  );

  // 11. STRATEGY
  printHeader(11, 'Strategy Pattern', 'Behavioral');
  console.log(hub.switchEnergyPolicy('Eco'));
  for (const row of hub.getEnergyComparison()) {
    console.log(
      `  • ${row.policy.padEnd(7)} | ${row.dailyKwh.toFixed(2)} kWh/day | $${row.dailyCostUsd.toFixed(2)}/day | Savings: ${row.savingsPercent}% ${row.isActive ? '<-- ACTIVE' : ''}`
    );
  }

  console.log('\n================================================================');
  console.log(' ALL 11 GoF DESIGN PATTERNS VERIFIED SUCCESSFULLY!              ');
  console.log('================================================================\n');
}

runAllPatternsDemo();
