import path from "node:path";
import plugins from "expo/config-plugins";

const TARGET = "HeyCapyWidgets";
const APP_GROUPS = "com.apple.security.application-groups";
const SWIFT = "sourcecode.swift";
const PICTURE = "image.png";
const ALARMS = "alarms/ios";
const EXTENSION = "widgets/ios/extension";
const IN_BOTH = [
  `${ALARMS}/ItemMetadata.swift`,
  `${ALARMS}/app/TickIntent.swift`,
  "widgets/ios/SharedLists.swift",
  "widgets/ios/SharedTicks.swift",
  "widgets/ios/app/TickOnWidget.swift",
];
const CODE = [
  `${ALARMS}/card/AlarmCard.swift`,
  ...[
    "HeyCapyWidgets.swift",
    "BucketWidget.swift",
    "BucketView.swift",
    "ChooseList.swift",
    "Lists.swift",
    "SampleLists.swift",
    "Due.swift",
    "Color+Hex.swift",
  ].map((file) => `${EXTENSION}/${file}`),
];
const PICTURES = [`${ALARMS}/card/capy.png`, `${EXTENSION}/capy-sitting.png`];

// Adds what heycapy shows outside the app to the iPhone project, as an extension of its own: the
// home screen widget and the lock screen card of a snoozed alarm
export default function withWidgets(config) {
  const bundleIdentifier = `${config.ios.bundleIdentifier}.widgets`;
  // The app and the extension share one folder through it
  const appGroup = `group.${config.ios.bundleIdentifier}`;
  withExtensionCredentials(config, bundleIdentifier, appGroup);
  plugins.withEntitlementsPlist(config, (mod) => {
    mod.modResults[APP_GROUPS] = [appGroup];
    return mod;
  });
  return plugins.withXcodeProject(config, (mod) => {
    const project = mod.modResults;
    if (project.pbxTargetByName(TARGET)) return mod;
    const objects = project.hash.project.objects;
    // Without these sections the app would not be made to wait for the extension
    objects.PBXTargetDependency ??= {};
    objects.PBXContainerItemProxy ??= {};

    const modules = path.relative(
      mod.modRequest.platformProjectRoot,
      path.dirname(import.meta.dirname)
    );
    const app = project.getFirstTarget().uuid;
    const extension = project.addTarget(TARGET, "app_extension", TARGET, bundleIdentifier).uuid;
    const sources = project.addBuildPhase([], "PBXSourcesBuildPhase", "Sources", extension);
    const resources = project.addBuildPhase([], "PBXResourcesBuildPhase", "Resources", extension);
    project.addBuildPhase([], "PBXFrameworksBuildPhase", "Frameworks", extension);
    const group = project.addPbxGroup([], TARGET, '""');
    delete group.pbxGroup.path;
    project.addToPbxGroup(group.uuid, project.getFirstProject().firstProject.mainGroup);

    const add = (file, type, phases) => {
      const fileRef = project.generateUuid();
      const name = path.basename(file);
      objects.PBXFileReference[fileRef] = {
        isa: "PBXFileReference",
        lastKnownFileType: type,
        name: `"${name}"`,
        path: `"${path.join(modules, file)}"`,
        sourceTree: '"<group>"',
      };
      objects.PBXFileReference[`${fileRef}_comment`] = name;
      group.pbxGroup.children.push({ value: fileRef, comment: name });
      for (const phase of phases) {
        const uuid = project.generateUuid();
        const comment = `${name} in ${TARGET}`;
        objects.PBXBuildFile[uuid] = { isa: "PBXBuildFile", fileRef, fileRef_comment: name };
        objects.PBXBuildFile[`${uuid}_comment`] = comment;
        phase.files.push({ value: uuid, comment });
      }
    };
    const appSources = project.pbxSourcesBuildPhaseObj(app);
    for (const file of IN_BOTH) add(file, SWIFT, [appSources, sources.buildPhase]);
    for (const file of CODE) add(file, SWIFT, [sources.buildPhase]);
    for (const file of PICTURES) add(file, PICTURE, [resources.buildPhase]);

    const { buildConfigurationList } = project.pbxNativeTargetSection()[extension];
    const { buildConfigurations } = project.pbxXCConfigurationList()[buildConfigurationList];
    for (const { value } of buildConfigurations) {
      Object.assign(project.pbxXCBuildConfigurationSection()[value].buildSettings, {
        APPLICATION_EXTENSION_API_ONLY: "YES",
        APP_GROUP: `"${appGroup}"`,
        CODE_SIGN_ENTITLEMENTS: `"${path.join(modules, EXTENSION, "HeyCapyWidgets.entitlements")}"`,
        CODE_SIGN_STYLE: "Automatic",
        CURRENT_PROJECT_VERSION: `"${config.ios.buildNumber ?? "1"}"`,
        GENERATE_INFOPLIST_FILE: "YES",
        INFOPLIST_FILE: `"${path.join(modules, EXTENSION, "Info.plist")}"`,
        INFOPLIST_KEY_CFBundleDisplayName: config.name,
        // The first iOS with widgets that can be tapped; the alarm card asks for a later one itself
        IPHONEOS_DEPLOYMENT_TARGET: "17.0",
        MARKETING_VERSION: `"${config.version}"`,
        SWIFT_VERSION: "5.0",
        TARGETED_DEVICE_FAMILY: '"1,2"',
      });
    }
    return mod;
  });
}

// Expo's cloud signs the extension too, once it knows about it
function withExtensionCredentials(config, bundleIdentifier, appGroup) {
  config.extra ??= {};
  config.extra.eas ??= {};
  config.extra.eas.build ??= {};
  const build = config.extra.eas.build;
  build.experimental ??= {};
  build.experimental.ios ??= {};
  build.experimental.ios.appExtensions = [
    ...(build.experimental.ios.appExtensions ?? []).filter((e) => e.targetName !== TARGET),
    {
      targetName: TARGET,
      bundleIdentifier,
      entitlements: { [APP_GROUPS]: [appGroup] },
    },
  ];
}
