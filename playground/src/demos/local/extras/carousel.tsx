import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { Example, ExampleWrapper } from "@/demos/example";

export default function CarouselVariants() {
  return (
    <ExampleWrapper>
      <Example title="Vertical">
        <Carousel orientation="vertical" className="mx-auto my-10 w-full max-w-xs">
          <CarouselContent className="h-48">
            {["First slide", "Second slide", "Third slide"].map((item) => (
              <CarouselItem key={item}><div className="grid h-full place-items-center rounded-lg border">{item}</div></CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious />
          <CarouselNext />
        </Carousel>
      </Example>
    </ExampleWrapper>
  );
}
