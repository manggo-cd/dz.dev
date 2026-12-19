import type { Metadata } from "next";
import { BlogShell } from "../../components/BlogShell";
import { essays } from "../../data/portfolio";
import mark from "../../../public/og.png";

const slug = "disproving-irrational-optimism";
const essay = essays.find((entry) => entry.id === slug)!;
const title = essay.name + " — Daniel Zhou";
const description = essay.summary;
const images = [
  {
    url: mark.src,
    width: mark.width,
    height: mark.height,
    alt: "Daniel Zhou’s abstract Z mark",
  },
];

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    type: "article",
    title,
    description,
    siteName: "dzhou.dev",
    images,
  },
  twitter: { card: "summary", title, description, images },
};

export default function DisprovingIrrationalOptimism() {
  return (
    <BlogShell slug={slug}>
      <p>
        A few years ago, I wrote an essay on optimism in which I coined the term{" "}
        <em>irrational optimism</em>. I made the argument that there was
        something inherently irrational about wanting to do big things, given
        that the status quo already works, and that many of the most rational
        people I knew had a particularly good sense of when to be irrational.
      </p>

      <p>
        Perhaps the more consequential claim I made in that essay was that
        rationality and optimism were, to some extent, mutually exclusive. I was
        eighteen at the time, just entering university, and had grown quite fond
        of this little philosophy of mine. I&apos;ve used the expression in
        countless conversations since and have heard it used by others on
        occasion, though I suspect I had very little to do with that.
      </p>

      <p>
        A couple of weeks ago, I brought it up in conversation with someone I
        have a tremendous amount of admiration for, who, over the course of the
        evening, managed to convince me that I had gotten it almost entirely
        backwards.
      </p>

      <p>
        I was telling her about how little conscious deliberation goes into a
        lot of the things I do. I tend to just <em>do</em>{" "}them, and this
        peculiar way of going about things permeates much of my life, right down
        to the way I write my exams (where it works rather poorly). I&apos;ve
        always had a fairly quiet confidence that if I do what I believe to be
        right, things will work out quite well for me, and I&apos;ve attributed
        much of this to my irrational optimism.
      </p>

      <p>
        She seemed to think I was quite rational, actually, and that I probably
        thought about things a great deal more than I gave myself credit for.
        What she took issue with was an assumption I&apos;d made some two years
        ago and hadn&apos;t thought to revisit since, that there was anything
        particularly rational about the status quo.
      </p>

      <p>
        We talked a little about what it might mean to start a company in the
        midst of an economic downturn. With capital becoming increasingly
        difficult to come by and prospective customers a little more reluctant
        to part with their money, it seems perfectly reasonable to postpone such
        an endeavour in favour of the security of a well-paying job at a large
        technology company.
      </p>

      <p>
        She pointed out that, given the state of the economy, there was a
        reasonable chance I&apos;d be laid off from that very company, a
        decision over which I&apos;d exercise remarkably little influence. In
        starting a company of my own, I&apos;d at least have a considerable say
        in the circumstances of its failure. There was also a compelling
        argument to be made that a company that had learnt to sustain itself
        through a period of scarcity would be exceptionally well equipped to
        flourish in a period of abundance.
      </p>

      <p>
        It occurred to me that I&apos;d somehow managed to have a recession in
        only one of my two hypothetical futures.
      </p>

      <p>
        What I found particularly interesting about our conversation was how, in
        examining much the same set of circumstances, we had arrived at two very
        different conclusions, one of which I had been quite comfortable
        dismissing as irrational before having given it much thought at all.
      </p>

      <p>
        I think people are generally quite good at understanding the things that
        immediately surround them. Where we tend to get a little carried away is
        in extrapolating from our rather intimate knowledge of a very small part
        of the world an understanding of how the rest of it ought to work. And
        given how much of our understanding of the world is borrowed from one
        another, I imagine there are a great many things we&apos;ve collectively
        come to accept as reasonable that would fare rather poorly under a
        little independent scrutiny.
      </p>

      <p>
        There is, of course, no particular virtue in disagreeing with everyone.
        What I find exciting is how often an earnest attempt at understanding
        something from first principles leads you somewhere you hadn&apos;t
        quite expected to find yourself, entertaining ideas that might have
        seemed terribly naive to you only a little while ago.
      </p>

      <p>
        She called me a <em>rational optimist</em>, an expression that rather
        neatly undid the premise of my original essay.
      </p>

      <p>
        I&apos;ve since come to appreciate that rationality can be a wonderful
        source of optimism. There are few things quite as encouraging as taking
        the time to understand why something you&apos;ve always wanted to do is
        supposedly impossible, only to discover that somewhere along the way,
        someone made an assumption that no longer holds, or perhaps never held
        to begin with.
      </p>

      <p>
        I suppose what I was trying to reconcile two years ago was my desire to
        see the world as it is with my affection for the way I imagined it could
        be. I&apos;d been under the impression that indulging in one required a
        certain dishonesty about the other.
      </p>

      <p>
        I&apos;m beginning to think that the more intimately you understand the
        world as it is, the more apparent it becomes just how much of it is
        yours to change.
      </p>
    </BlogShell>
  );
}
