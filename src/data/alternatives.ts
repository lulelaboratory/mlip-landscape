import { getModelNodes } from "./landscape-fill-status";

export const guideTitle = "MLIP alternatives for molecular dynamics, crystals and molecules";
export const guideIntro =
  "Are you choosing a method to train or a set of weights to run? MACE is an architecture you can fit to your data. MACE-MP-0 is a pretrained potential built with that architecture. The distinction changes which alternatives make sense.";

const catalogue = new Map(getModelNodes().map((model) => [model.id, model]));

// Keep each comparison tied to the exact catalogue entries and the primary
// sources that support the distinctions here. Reuse it in HTML and Markdown.
function option(id: string, distinction: string, reference?: string) {
  const model = catalogue.get(id);
  const source = reference ?? model?.paperUrl;
  if (!model || !source) throw new Error(`Missing model or source for ${id}`);
  return { id, label: model.label, href: `/models/${encodeURIComponent(id)}`, distinction, source };
}

export const comparisons = [
  {
    anchor: "training",
    task: "Train a force field",
    question: "What are alternatives to MACE for molecular dynamics?",
    answer:
      "If you have reference energies and forces, compare NequIP and Allegro with MACE. NequIP is a useful baseline for equivariant message passing. Try Allegro when you need a strictly local architecture for parallel simulations.",
    options: [
      option("mace", "Combines information from several neighbors in higher body order messages. Use it as the reference for your comparison."),
      option("nequip", "Passes geometric features between neighbors. Increasing the number of layers lets information travel farther through the structure."),
      option("allegro", "Builds local atomic environments without passing messages between atoms. That locality is useful when splitting a large simulation across devices."),
    ],
    check:
      "Train on the same structures with the same reference method. Hold out whole trajectories, then compare force errors, energy drift and time per simulation step on the same hardware.",
  },
  {
    anchor: "crystals",
    task: "Relax a crystal",
    question: "What can I use instead of MACE-MP-0 or CHGNet for crystals?",
    answer:
      "For inorganic crystal relaxation, M3GNet is a third pretrained option. Include CHGNet when local magnetic moments matter. Compare the exact checkpoints on the phases you plan to simulate.",
    options: [
      option("mace_mp0", "The original MACE-MP models learned from Materials Project trajectories. Record the checkpoint version because later releases changed the fit.", "https://github.com/ACEsuit/mace-foundations/blob/main/README.md"),
      option("chgnet", "Uses magnetic moments alongside energies, forces and stresses during training. This gives you an additional quantity to check in magnetic materials."),
      option("m3gnet", "Uses three-body interactions and learned from Materials Project structural relaxations. It offers a different graph architecture for the same task."),
    ],
    check:
      "Relax identical starting structures and compare lattice parameters and relative energies against consistent reference calculations. For a surface or defect, include that environment in the test set.",
  },
  {
    anchor: "molecules",
    task: "Compare conformers",
    question: "Which ANI potential fits a small organic molecule?",
    answer:
      "Check the elements first. For a molecule containing only H, C, N and O, compare ANI-1x and ANI-1ccx. For a chlorinated molecule, ANI-2x is the only one of these three that covers chlorine.",
    options: [
      option("ani_1x", "Uses density functional theory (DFT) data selected through active learning for molecules containing H, C, N and O.", "https://www.nature.com/articles/s41597-020-0473-z"),
      option("ani_1ccx", "Uses transfer learning to approximate coupled-cluster energies for the same four elements. It changes the reference target without expanding the element set."),
      option("ani", "Extends element coverage to S, F and Cl in addition to H, C, N and O. Check whether your bonding environments resemble the training examples."),
    ],
    check:
      "Compare energy differences between conformers of the same molecule. Include a strained geometry and check the order of low-energy conformers against your reference method.",
  },
].map((group) => ({
  ...group,
  compareHref: `/compare?models=${group.options.map(({ id }) => encodeURIComponent(id)).join(",")}`,
}));
