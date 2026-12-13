import type { Metadata } from "next";

import { PageHeader } from "@/components/PageHeader";
import { PhotoRolls } from "@/components/PhotoRolls";
import { getPhotos } from "@/lib/api";
import { imageUrl } from "@/lib/image";
import { pageMeta } from "@/lib/seo";
import { Paper } from "@/ui/zine";

export async function generateMetadata(): Promise<Metadata> {
  const first = (await getPhotos())[0];
  const cover = first ? imageUrl(first.image) : null;
  return pageMeta({
    title: "Penn Through My Eyes",
    description:
      "Three disposable cameras passed from student to student, one photo a day each: candid, unfiltered moments of life at Penn through the eyes of its community.",
    path: "/throughmyeyes",
    image: cover && first ? { url: cover, width: first.width, height: first.height, alt: "A photo from Penn Through My Eyes" } : null,
  });
}

export default async function ThroughMyEyesPage() {
  const photos = await getPhotos();
  return (
    <>
      <PageHeader
        title="Penn Through My Eyes"
        intro="Three disposable cameras, passed between students. Each person took one photo a day before handing the camera to someone new."
      />
      <div className="shell">
        <PhotoRolls photos={photos} />
      </div>
      <div className="shell-reading mt-24">
        <Paper as="section" seed="about-ptme" stock="lined" pad="notebook-margin" tape="top" tilt={0} aria-labelledby="about-ptme">
          <div className="flex flex-col gap-rule text-18 leading-rule">
            <h2 id="about-ptme" className="type text-28 leading-rule">
              About the project
            </h2>
            <p>
              Penn Through My Eyes captures the daily lives and stories of Penn students through disposable cameras. Across three cameras we collected a series
              of authentic, unfiltered moments that show the diversity and spontaneity of life at Penn.
            </p>
            <p>Each image tells its own story, seen through a different person&apos;s eyes.</p>
          </div>
        </Paper>
      </div>
    </>
  );
}
