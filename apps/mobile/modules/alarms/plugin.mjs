import path from "node:path";
import plugins from "expo/config-plugins";

const TARGET = "AlarmCard";
const SHARED = ["ItemMetadata.swift", "app/TickIntent.swift"];

// Adds the lock screen card of a snoozed alarm to the iPhone project, as an extension of its own
export default function withAlarmCard(config) {
  const bundleIdentifier = `${config.ios.bundleIdentifier}.alarmcard`;
  withExtensionCredentials(config, bundleIdentifier);
  return plugins.withXcodeProject(config, (mod) => {
    const project = mod.modResults;
    if (project.pbxTargetByName(TARGET)) return mod;
    const objects = project.hash.project.objects;
    // Without these sections the app would not be made to wait for the card
    objects.PBXTargetDependency ??= {};
    objects.PBXContainerItemProxy ??= {};

    const ios = path.relative(
      mod.modRequest.platformProjectRoot,
      path.join(import.meta.dirname, "ios")
    );
    const app = project.getFirstTarget().uuid;
    const card = project.addTarget(TARGET, "app_extension", TARGET, bundleIdentifier).uuid;
    const sources = project.addBuildPhase([], "PBXSourcesBuildPhase", "Sources", card);
    const resources = project.addBuildPhase([], "PBXResourcesBuildPhase", "Resources", card);
    project.addBuildPhase([], "PBXFrameworksBuildPhase", "Frameworks", card);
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
        path: `"${path.join(ios, file)}"`,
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
    for (const file of SHARED) add(file, "sourcecode.swift", [appSources, sources.buildPhase]);
    add("card/AlarmCard.swift", "sourcecode.swift", [sources.buildPhase]);
    add("card/capy.png", "image.png", [resources.buildPhase]);

    const { buildConfigurationList } = project.pbxNativeTargetSection()[card];
    const { buildConfigurations } = project.pbxXCConfigurationList()[buildConfigurationList];
    for (const { value } of buildConfigurations) {
      Object.assign(project.pbxXCBuildConfigurationSection()[value].buildSettings, {
        APPLICATION_EXTENSION_API_ONLY: "YES",
        CODE_SIGN_STYLE: "Automatic",
        CURRENT_PROJECT_VERSION: `"${config.ios.buildNumber ?? "1"}"`,
        GENERATE_INFOPLIST_FILE: "YES",
        INFOPLIST_FILE: `"${path.join(ios, "card/Info.plist")}"`,
        INFOPLIST_KEY_CFBundleDisplayName: config.name,
        // The first iOS with real alarms; on an older one the card is left alone
        IPHONEOS_DEPLOYMENT_TARGET: "26.0",
        MARKETING_VERSION: `"${config.version}"`,
        SWIFT_VERSION: "5.0",
        TARGETED_DEVICE_FAMILY: '"1,2"',
      });
    }
    return mod;
  });
}

// Expo's cloud signs the card too, once it knows about it
function withExtensionCredentials(config, bundleIdentifier) {
  config.extra ??= {};
  config.extra.eas ??= {};
  config.extra.eas.build ??= {};
  const build = config.extra.eas.build;
  build.experimental ??= {};
  build.experimental.ios ??= {};
  build.experimental.ios.appExtensions = [
    ...(build.experimental.ios.appExtensions ?? []).filter((e) => e.targetName !== TARGET),
    { targetName: TARGET, bundleIdentifier },
  ];
}
