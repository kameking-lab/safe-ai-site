require 'xcodeproj'
require 'fileutils'

# Simulator-only purchase check. Adds a UI test target and attaches Anzen.storekit to the
# App scheme (Run and Test). Never used by the signed App Store workflow.
root = File.expand_path('..', __dir__)
Dir.chdir(root)
project_path = 'ios/App/App.xcodeproj'
project = Xcodeproj::Project.open(project_path)
app = project.targets.find { |item| item.name == 'App' } or abort 'App target missing'

FileUtils.mkdir_p('ios/App/AppUITests')
FileUtils.cp('ios-resources/AppUITests/AnzenPurchaseUITests.swift', 'ios/App/AppUITests/AnzenPurchaseUITests.swift')
FileUtils.cp('ios-resources/Anzen.storekit', 'ios/App/App/Anzen.storekit')
# Xcode resolves the scheme's relative StoreKit path from a base that is not documented.
# CI-only copies at every candidate base make '../../App/Anzen.storekit' resolve either way.
['ios/App/App.xcodeproj/App', 'App', 'ios/App'].each do |dir|
  FileUtils.mkdir_p(dir)
  FileUtils.cp('ios-resources/Anzen.storekit', File.join(dir, 'Anzen.storekit'))
end

ui = project.targets.find { |item| item.name == 'AppUITests' }
ui ||= project.new_target(:ui_test_bundle, 'AppUITests', :ios, '16.0')
ui.add_dependency(app) unless ui.dependencies.any? { |dependency| dependency.target == app }
group = project.main_group.find_subpath('AppUITests', true)
group.set_source_tree('<group>')
group.set_path('AppUITests')
source = group.files.find { |file| file.path == 'AnzenPurchaseUITests.swift' } || group.new_reference('AnzenPurchaseUITests.swift')
ui.add_file_references([source]) unless ui.source_build_phase.files_references.include?(source)
# SKTestSession(configurationFileNamed: "Anzen") reads the file from the UI test bundle.
FileUtils.cp('ios-resources/Anzen.storekit', 'ios/App/AppUITests/Anzen.storekit')
storekit_ref = group.files.find { |file| file.path == 'Anzen.storekit' } || group.new_reference('Anzen.storekit')
ui.resources_build_phase.add_file_reference(storekit_ref, true)
ui.add_system_framework('StoreKitTest')
ui.build_configurations.each do |configuration|
  configuration.build_settings.merge!({
    'PRODUCT_BUNDLE_IDENTIFIER' => 'jp.anzen-ai-portal.app.uitests', 'PRODUCT_NAME' => '$(TARGET_NAME)',
    'TEST_TARGET_NAME' => 'App', 'SWIFT_VERSION' => '5.0', 'TARGETED_DEVICE_FAMILY' => '1,2',
    'IPHONEOS_DEPLOYMENT_TARGET' => '16.0', 'GENERATE_INFOPLIST_FILE' => 'YES', 'CODE_SIGN_STYLE' => 'Manual'
  })
end
attributes = project.root_object.attributes
attributes['TargetAttributes'] ||= {}
attributes['TargetAttributes'][ui.uuid] = { 'TestTargetID' => app.uuid }

app_group = project.main_group.find_subpath('App', false) or abort 'App group missing'
app_group.files.find { |file| file.path == 'Anzen.storekit' } || app_group.new_reference('Anzen.storekit')
project.save

scheme_dir = File.join(project_path, 'xcshareddata', 'xcschemes')
scheme_path = File.join(scheme_dir, 'App.xcscheme')
scheme = File.exist?(scheme_path) ? Xcodeproj::XCScheme.new(scheme_path) : Xcodeproj::XCScheme.new
scheme.configure_with_targets(app, nil) unless File.exist?(scheme_path)
unless scheme.test_action.testables.any? { |testable| testable.buildable_references.any? { |ref| ref.target_name == 'AppUITests' } }
  scheme.test_action.add_testable(Xcodeproj::XCScheme::TestAction::TestableReference.new(ui))
end
# Relative to the folder that contains App.xcodeproj's parent, as Xcode writes it.
storekit = '../../App/Anzen.storekit'
[scheme.launch_action, scheme.test_action].each do |action|
  element = action.xml_element
  element.elements.delete_all('StoreKitConfigurationFileReference')
  element.add_element('StoreKitConfigurationFileReference', { 'identifier' => storekit })
end
scheme.save_as(project_path, 'App', true)
puts "Configured AppUITests and StoreKit configuration #{storekit}"
puts File.read(File.join(scheme_dir, 'App.xcscheme')).lines.grep(/StoreKit|TestAction|LaunchAction/).join
