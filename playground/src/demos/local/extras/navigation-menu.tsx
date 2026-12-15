import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu"
import { Example, ExampleWrapper } from "@/demos/example"

export default function NavigationMenuStatesExample() {
  return (
    <ExampleWrapper>
      <Example title="Active link, disabled trigger and end-aligned popup" className="p-6 sm:p-8">
        <NavigationMenu align="end" aria-label="Example navigation">
          <NavigationMenuList className="flex-wrap justify-start">
            <NavigationMenuItem>
              <NavigationMenuLink active href="?component=navigation-menu">
                Overview
              </NavigationMenuLink>
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuTrigger disabled className="aria-disabled:opacity-50">
                Reports
              </NavigationMenuTrigger>
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuTrigger>Resources</NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="w-48">
                  <li>
                    <NavigationMenuLink href="https://ui.shadcn.com/docs/components/navigation-menu">
                      Component documentation
                    </NavigationMenuLink>
                  </li>
                  <li>
                    <NavigationMenuLink href="https://base-ui.com/react/components/navigation-menu">
                      Base UI API
                    </NavigationMenuLink>
                  </li>
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
      </Example>
      <Example title="Vertical navigation">
        <NavigationMenu orientation="vertical" aria-label="Component guides">
          <NavigationMenuList className="flex-col items-stretch">
            {["Button", "Checkbox", "Switch"].map((name) => (
              <NavigationMenuItem key={name}>
                <NavigationMenuLink href={`?component=${name.toLowerCase()}`}>{name}</NavigationMenuLink>
              </NavigationMenuItem>
            ))}
          </NavigationMenuList>
        </NavigationMenu>
      </Example>
    </ExampleWrapper>
  )
}
