Pod::Spec.new do |s|
  s.name           = 'Alarms'
  s.version        = '1.0.0'
  s.summary        = 'Rings an alarm for urgent items'
  s.homepage       = 'https://heycapy.xyz'
  s.license        = 'UNLICENSED'
  s.author         = 'heycapy'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.weak_frameworks = 'AlarmKit'

  s.source_files = '**/*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
