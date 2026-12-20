# Documentation

Nova Fluent applies Microsoft Fluent UI themes to the Base Nova components already in your application. Start with the guide that matches your task.

## Use the theme

- [Install the registry item](../README.md#install-into-an-existing-base-nova-app) and [choose a provider](../README.md#wrap-the-app-in-fluentprovider).
- [Look up public classes and tokens](../README.md#public-api-for-v1) or [compare the same controls in Nova and Fluent](../playground/README.md#compare-themes).
- [Embed independent widgets](embedded.md) when another application owns the page, stylesheets and modal lifecycle.
- [Configure server rendering](../README.md#server-rendering-with-nextjs-app-router) or review [React 18 ref limitations](../README.md#react-1831-and-refs).

## Extend and verify the theme

| Task | Guide |
| --- | --- |
| Decide where to implement a style | [Theme architecture](architecture.md) |
| Find the generator, token mappings and provider sources | [Theme source guide](../theme/README.md) |
| Update demos or inspect example code | [Playground guide](../playground/README.md) |
| Run the checks before a pull request | [Contributing](../CONTRIBUTING.md#before-opening-a-pull-request) |
| Interpret visual comparisons, CSS sizes and integration tests | [Testing and validation](validation.md) |

## Releases and migration

Read the [changelog](../CHANGELOG.md) for breaking changes and the [verification record](validation.md#release-candidate-verification) for the tested artifact and its limitations. Follow the [migration guide](../README.md#migrating-from-pre-v1) when replacing an older item.
